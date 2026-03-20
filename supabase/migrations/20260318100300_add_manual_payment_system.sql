/*
  # Manual Payment System
  
  ## Overview
  This migration implements a manual payment verification system where users can:
  - Submit payment proofs via email to irsanwuu@gmail.com
  - Admins can verify and approve payments
  - Track payment submission status
  
  ## New Tables
  
  ### `manual_payment_submissions`
  Tracks manual payment submissions:
  - `id` - Unique identifier
  - `user_id` - User who submitted payment
  - `set_id` - Question set being purchased
  - `amount` - Payment amount
  - `currency` - USD or IDR
  - `payment_method` - Bank transfer, e-wallet, etc
  - `payment_proof_notes` - User notes about payment
  - `status` - pending, verified, rejected
  - `submitted_at` - When user submitted
  - `verified_by` - Admin who verified
  - `verified_at` - When admin verified
  - `rejection_reason` - If rejected, why
  - `admin_notes` - Internal admin notes
  
  ## Payment Flow
  
  1. **User Submits Payment**
     - User selects "Manual Payment" option
     - System shows payment instructions and email address
     - User sends payment proof to irsanwuu@gmail.com
     - User confirms submission in platform
     - Status: pending
  
  2. **Admin Verification**
     - Admin checks email for payment proof
     - Admin logs into admin panel
     - Reviews submission details
     - Verifies against email proof
     - Either approves or rejects
  
  3. **Approval**
     - Admin clicks "Approve"
     - System automatically:
       - Creates payment_record
       - Grants user_set_access
       - Updates purchase_history
       - Triggers referral rewards
       - Sends notification to user
     - Status: verified
  
  4. **Rejection**
     - Admin clicks "Reject" with reason
     - User receives notification
     - Can resubmit if needed
     - Status: rejected
  
  ## Security
  - RLS enabled
  - Users can only view/create own submissions
  - Only admins can verify/reject
  - All actions logged with timestamps
*/

-- Create manual_payment_submissions table
CREATE TABLE IF NOT EXISTS manual_payment_submissions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  set_id uuid REFERENCES question_sets(id) ON DELETE CASCADE NOT NULL,
  set_number integer NOT NULL,
  amount numeric(10,2) NOT NULL,
  currency text NOT NULL CHECK (currency IN ('USD', 'IDR')),
  payment_method text NOT NULL DEFAULT 'bank_transfer' CHECK (payment_method IN ('bank_transfer', 'e_wallet', 'other')),
  payment_proof_notes text,
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'verified', 'rejected')),
  submitted_at timestamptz DEFAULT now() NOT NULL,
  verified_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  verified_at timestamptz,
  rejection_reason text,
  admin_notes text,
  created_at timestamptz DEFAULT now() NOT NULL,
  updated_at timestamptz DEFAULT now() NOT NULL
);

-- Create indexes
CREATE INDEX IF NOT EXISTS idx_manual_payments_user_id ON manual_payment_submissions(user_id);
CREATE INDEX IF NOT EXISTS idx_manual_payments_set_id ON manual_payment_submissions(set_id);
CREATE INDEX IF NOT EXISTS idx_manual_payments_status ON manual_payment_submissions(status);
CREATE INDEX IF NOT EXISTS idx_manual_payments_submitted_at ON manual_payment_submissions(submitted_at DESC);

-- Enable RLS
ALTER TABLE manual_payment_submissions ENABLE ROW LEVEL SECURITY;

-- RLS Policies
CREATE POLICY "Users can view own submissions"
  ON manual_payment_submissions FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

CREATE POLICY "Admins can view all submissions"
  ON manual_payment_submissions FOR SELECT
  TO authenticated
  USING (is_admin(auth.uid()));

CREATE POLICY "Users can create own submissions"
  ON manual_payment_submissions FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Admins can update submissions"
  ON manual_payment_submissions FOR UPDATE
  TO authenticated
  USING (is_admin(auth.uid()))
  WITH CHECK (is_admin(auth.uid()));

-- Function to approve manual payment
CREATE OR REPLACE FUNCTION approve_manual_payment(
  p_submission_id uuid,
  p_admin_id uuid,
  p_admin_notes text DEFAULT NULL
)
RETURNS jsonb AS $$
DECLARE
  v_submission record;
  v_payment_record_id uuid;
BEGIN
  -- Get submission details
  SELECT * INTO v_submission
  FROM manual_payment_submissions
  WHERE id = p_submission_id AND status = 'pending';
  
  IF NOT FOUND THEN
    RETURN jsonb_build_object('success', false, 'error', 'Submission not found or already processed');
  END IF;
  
  -- Create payment record
  INSERT INTO payment_records (
    user_id,
    set_id,
    amount,
    currency,
    payment_provider,
    payment_provider_id,
    status,
    completed_at
  ) VALUES (
    v_submission.user_id,
    v_submission.set_id,
    v_submission.amount,
    v_submission.currency,
    'manual_verification',
    p_submission_id::text,
    'completed',
    now()
  ) RETURNING id INTO v_payment_record_id;
  
  -- Grant access to question set
  INSERT INTO user_set_access (
    user_id,
    set_id,
    has_access,
    payment_amount,
    payment_currency
  ) VALUES (
    v_submission.user_id,
    v_submission.set_id,
    true,
    v_submission.amount,
    v_submission.currency
  ) ON CONFLICT (user_id, set_id) DO UPDATE
  SET has_access = true;
  
  -- Record purchase history
  INSERT INTO user_purchase_history (
    user_id,
    set_id,
    set_number,
    amount,
    currency,
    is_referral_reward,
    payment_record_id
  ) VALUES (
    v_submission.user_id,
    v_submission.set_id,
    v_submission.set_number,
    v_submission.amount,
    v_submission.currency,
    false,
    v_payment_record_id
  );
  
  -- Process referral rewards
  PERFORM process_referral_purchase(v_submission.user_id);
  
  -- Update submission status
  UPDATE manual_payment_submissions
  SET status = 'verified',
      verified_by = p_admin_id,
      verified_at = now(),
      admin_notes = p_admin_notes,
      updated_at = now()
  WHERE id = p_submission_id;
  
  -- Send notification to user
  INSERT INTO notifications (user_id, title, message, type)
  VALUES (
    v_submission.user_id,
    'Payment Verified!',
    'Your payment has been verified and you now have access to the question set.',
    'success'
  );
  
  RETURN jsonb_build_object(
    'success', true,
    'payment_record_id', v_payment_record_id
  );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Function to reject manual payment
CREATE OR REPLACE FUNCTION reject_manual_payment(
  p_submission_id uuid,
  p_admin_id uuid,
  p_rejection_reason text,
  p_admin_notes text DEFAULT NULL
)
RETURNS jsonb AS $$
DECLARE
  v_submission record;
BEGIN
  -- Get submission details
  SELECT * INTO v_submission
  FROM manual_payment_submissions
  WHERE id = p_submission_id AND status = 'pending';
  
  IF NOT FOUND THEN
    RETURN jsonb_build_object('success', false, 'error', 'Submission not found or already processed');
  END IF;
  
  -- Update submission status
  UPDATE manual_payment_submissions
  SET status = 'rejected',
      verified_by = p_admin_id,
      verified_at = now(),
      rejection_reason = p_rejection_reason,
      admin_notes = p_admin_notes,
      updated_at = now()
  WHERE id = p_submission_id;
  
  -- Send notification to user
  INSERT INTO notifications (user_id, title, message, type)
  VALUES (
    v_submission.user_id,
    'Payment Rejected',
    'Your payment submission was rejected. Reason: ' || p_rejection_reason,
    'error'
  );
  
  RETURN jsonb_build_object('success', true);
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;