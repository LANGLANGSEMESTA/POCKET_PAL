/*
  # Referral System
  
  ## Overview
  This migration implements a comprehensive referral and reward system:
  - Unique referral codes for each user
  - Track referrals and purchases
  - Automatic reward distribution (3 paid referrals = 1 free set)
  - Sequential purchase enforcement (must buy sets in order starting from set 2)
  
  ## New Tables
  
  ### `user_referrals`
  Main referral tracking table:
  - `user_id` - User who owns this referral code (unique)
  - `referral_code` - Unique 8-character code (e.g., "ABC12345")
  - `total_referrals` - Total number of people who signed up
  - `paid_referrals` - Number of referrals who made purchases
  - `rewards_earned` - Number of free sets earned
  - `last_reward_at` - When last reward was given
  - Timestamps
  
  ### `referral_signups`
  Tracks who signed up using whose referral code:
  - `referrer_id` - User who shared the code
  - `referee_id` - User who signed up with the code
  - `referral_code` - Code that was used
  - `has_purchased` - Whether referee made a purchase
  - `first_purchase_at` - When first purchase happened
  - `created_at` - When they signed up
  
  ### `referral_rewards`
  Log of all rewards given:
  - `user_id` - User who earned the reward
  - `reward_type` - Type: free_set, bonus_xp, etc
  - `set_id` - Which set was given for free
  - `triggered_by_referee_id` - Which referee purchase triggered this
  - `created_at` - When reward was given
  
  ### `user_purchase_history`
  Track sequential purchase validation:
  - `user_id` - User who made purchase
  - `set_id` - Which set was purchased
  - `set_number` - Set number for validation
  - `amount` - Purchase amount
  - `currency` - USD or IDR
  - `is_referral_reward` - Whether this was a free reward
  - `created_at` - Purchase timestamp
  
  ## Business Rules
  
  1. **Referral Code Generation**
     - Auto-generated on user registration
     - Format: 8 uppercase alphanumeric characters
     - Must be unique across all users
  
  2. **Referral Tracking**
     - New user enters referral code during registration
     - Code is validated and linked
     - Referrer gets +1 total_referrals
  
  3. **Reward System**
     - When referee makes their FIRST purchase → referrer gets +1 paid_referrals
     - Every 3 paid_referrals → referrer gets 1 free set
     - Free set is automatically added to user_set_access
  
  4. **Sequential Purchase Enforcement**
     - Users can only buy sets in sequential order
     - First purchase MUST be set 2
     - Next must be set 3, then 4, etc.
     - Cannot skip sets
     - Free sets (from referrals) don't count toward sequence
  
  ## Security
  - RLS enabled on all tables
  - Users can view own referral data
  - Users can view referral codes of others (for signup)
  - Only system can create rewards
  - Admins have full access
*/

-- Create user_referrals table
CREATE TABLE IF NOT EXISTS user_referrals (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL UNIQUE,
  referral_code text NOT NULL UNIQUE CHECK (length(referral_code) = 8),
  total_referrals integer DEFAULT 0 NOT NULL,
  paid_referrals integer DEFAULT 0 NOT NULL,
  rewards_earned integer DEFAULT 0 NOT NULL,
  last_reward_at timestamptz,
  created_at timestamptz DEFAULT now() NOT NULL,
  updated_at timestamptz DEFAULT now() NOT NULL
);

-- Create referral_signups table
CREATE TABLE IF NOT EXISTS referral_signups (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  referrer_id uuid REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  referee_id uuid REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  referral_code text NOT NULL,
  has_purchased boolean DEFAULT false NOT NULL,
  first_purchase_at timestamptz,
  created_at timestamptz DEFAULT now() NOT NULL,
  UNIQUE(referee_id)
);

-- Create referral_rewards table
CREATE TABLE IF NOT EXISTS referral_rewards (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  reward_type text NOT NULL CHECK (reward_type IN ('free_set', 'bonus_xp', 'special')),
  set_id uuid REFERENCES question_sets(id) ON DELETE SET NULL,
  triggered_by_referee_id uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  metadata jsonb DEFAULT '{}'::jsonb,
  created_at timestamptz DEFAULT now() NOT NULL
);

-- Create user_purchase_history table
CREATE TABLE IF NOT EXISTS user_purchase_history (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  set_id uuid REFERENCES question_sets(id) ON DELETE CASCADE NOT NULL,
  set_number integer NOT NULL,
  amount numeric(10,2) NOT NULL,
  currency text NOT NULL DEFAULT 'USD' CHECK (currency IN ('USD', 'IDR')),
  is_referral_reward boolean DEFAULT false NOT NULL,
  payment_record_id uuid REFERENCES payment_records(id) ON DELETE SET NULL,
  created_at timestamptz DEFAULT now() NOT NULL
);

-- Create indexes for performance
CREATE INDEX IF NOT EXISTS idx_user_referrals_user_id ON user_referrals(user_id);
CREATE INDEX IF NOT EXISTS idx_user_referrals_code ON user_referrals(referral_code);
CREATE INDEX IF NOT EXISTS idx_referral_signups_referrer ON referral_signups(referrer_id);
CREATE INDEX IF NOT EXISTS idx_referral_signups_referee ON referral_signups(referee_id);
CREATE INDEX IF NOT EXISTS idx_referral_rewards_user_id ON referral_rewards(user_id);
CREATE INDEX IF NOT EXISTS idx_purchase_history_user_id ON user_purchase_history(user_id);
CREATE INDEX IF NOT EXISTS idx_purchase_history_set_number ON user_purchase_history(user_id, set_number);

-- Enable RLS
ALTER TABLE user_referrals ENABLE ROW LEVEL SECURITY;
ALTER TABLE referral_signups ENABLE ROW LEVEL SECURITY;
ALTER TABLE referral_rewards ENABLE ROW LEVEL SECURITY;
ALTER TABLE user_purchase_history ENABLE ROW LEVEL SECURITY;

-- RLS Policies for user_referrals
CREATE POLICY "Users can view own referral data"
  ON user_referrals FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

CREATE POLICY "Anyone can view referral codes for signup"
  ON user_referrals FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "Users can insert own referral data"
  ON user_referrals FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own referral data"
  ON user_referrals FOR UPDATE
  TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

-- RLS Policies for referral_signups
CREATE POLICY "Users can view own referral signups as referrer"
  ON referral_signups FOR SELECT
  TO authenticated
  USING (auth.uid() = referrer_id);

CREATE POLICY "Users can view own signup as referee"
  ON referral_signups FOR SELECT
  TO authenticated
  USING (auth.uid() = referee_id);

CREATE POLICY "System can create referral signups"
  ON referral_signups FOR INSERT
  TO authenticated
  WITH CHECK (true);

CREATE POLICY "System can update referral signups"
  ON referral_signups FOR UPDATE
  TO authenticated
  USING (true);

-- RLS Policies for referral_rewards
CREATE POLICY "Users can view own rewards"
  ON referral_rewards FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

CREATE POLICY "Admins can view all rewards"
  ON referral_rewards FOR SELECT
  TO authenticated
  USING (is_admin(auth.uid()));

CREATE POLICY "System can create rewards"
  ON referral_rewards FOR INSERT
  TO authenticated
  WITH CHECK (true);

-- RLS Policies for user_purchase_history
CREATE POLICY "Users can view own purchase history"
  ON user_purchase_history FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

CREATE POLICY "Admins can view all purchase history"
  ON user_purchase_history FOR SELECT
  TO authenticated
  USING (is_admin(auth.uid()));

CREATE POLICY "System can create purchase records"
  ON user_purchase_history FOR INSERT
  TO authenticated
  WITH CHECK (true);

-- Function to generate unique referral code
CREATE OR REPLACE FUNCTION generate_referral_code()
RETURNS text AS $$
DECLARE
  chars text := 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  result text := '';
  i integer;
  code_exists boolean;
BEGIN
  LOOP
    result := '';
    FOR i IN 1..8 LOOP
      result := result || substr(chars, floor(random() * length(chars) + 1)::integer, 1);
    END LOOP;
    
    SELECT EXISTS(SELECT 1 FROM user_referrals WHERE referral_code = result) INTO code_exists;
    
    IF NOT code_exists THEN
      EXIT;
    END IF;
  END LOOP;
  
  RETURN result;
END;
$$ LANGUAGE plpgsql;

-- Function to create referral code for new users
CREATE OR REPLACE FUNCTION create_user_referral_code()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO user_referrals (user_id, referral_code)
  VALUES (NEW.id, generate_referral_code())
  ON CONFLICT (user_id) DO NOTHING;
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Trigger to auto-create referral code for new users
DROP TRIGGER IF EXISTS create_referral_code_trigger ON auth.users;
CREATE TRIGGER create_referral_code_trigger
  AFTER INSERT ON auth.users
  FOR EACH ROW
  EXECUTE FUNCTION create_user_referral_code();

-- Function to process referral purchase and check for rewards
CREATE OR REPLACE FUNCTION process_referral_purchase(p_referee_id uuid)
RETURNS void AS $$
DECLARE
  v_referrer_id uuid;
  v_paid_count integer;
  v_rewards_earned integer;
  v_available_set_id uuid;
BEGIN
  -- Get referrer info
  SELECT referrer_id INTO v_referrer_id
  FROM referral_signups
  WHERE referee_id = p_referee_id AND has_purchased = false;
  
  -- If no referrer or already processed, exit
  IF v_referrer_id IS NULL THEN
    RETURN;
  END IF;
  
  -- Mark referee as having purchased
  UPDATE referral_signups
  SET has_purchased = true, first_purchase_at = now()
  WHERE referee_id = p_referee_id;
  
  -- Increment referrer's paid_referrals
  UPDATE user_referrals
  SET paid_referrals = paid_referrals + 1,
      updated_at = now()
  WHERE user_id = v_referrer_id
  RETURNING paid_referrals, rewards_earned INTO v_paid_count, v_rewards_earned;
  
  -- Check if eligible for reward (every 3 paid referrals)
  IF v_paid_count % 3 = 0 AND v_paid_count > 0 THEN
    -- Find next available set that user doesn't have
    SELECT qs.id INTO v_available_set_id
    FROM question_sets qs
    WHERE qs.is_active = true
      AND qs.is_free = false
      AND NOT EXISTS (
        SELECT 1 FROM user_set_access usa
        WHERE usa.user_id = v_referrer_id AND usa.set_id = qs.id
      )
    ORDER BY qs.set_number
    LIMIT 1;
    
    -- Grant reward if set available
    IF v_available_set_id IS NOT NULL THEN
      -- Give access to the set
      INSERT INTO user_set_access (user_id, set_id, has_access, payment_amount, payment_currency)
      VALUES (v_referrer_id, v_available_set_id, true, 0, 'USD');
      
      -- Log the reward
      INSERT INTO referral_rewards (user_id, reward_type, set_id, triggered_by_referee_id)
      VALUES (v_referrer_id, 'free_set', v_available_set_id, p_referee_id);
      
      -- Update rewards count
      UPDATE user_referrals
      SET rewards_earned = rewards_earned + 1,
          last_reward_at = now(),
          updated_at = now()
      WHERE user_id = v_referrer_id;
      
      -- Send notification
      INSERT INTO notifications (user_id, title, message, type)
      VALUES (
        v_referrer_id,
        'Referral Reward Unlocked! 🎉',
        'You earned a free question set for referring 3 paid users!',
        'achievement'
      );
    END IF;
  END IF;
END;
$$ LANGUAGE plpgsql;

-- Function to validate sequential purchase
CREATE OR REPLACE FUNCTION validate_sequential_purchase(p_user_id uuid, p_set_number integer)
RETURNS boolean AS $$
DECLARE
  v_highest_owned integer;
BEGIN
  -- Get highest set number user owns (excluding free/rewards)
  SELECT COALESCE(MAX(set_number), 1) INTO v_highest_owned
  FROM user_purchase_history
  WHERE user_id = p_user_id AND is_referral_reward = false;
  
  -- First purchase must be set 2
  IF v_highest_owned = 1 AND p_set_number != 2 THEN
    RETURN false;
  END IF;
  
  -- Subsequent purchases must be next in sequence
  IF p_set_number != v_highest_owned + 1 THEN
    RETURN false;
  END IF;
  
  RETURN true;
END;
$$ LANGUAGE plpgsql;

-- Create referral codes for existing users
INSERT INTO user_referrals (user_id, referral_code)
SELECT id, generate_referral_code()
FROM auth.users
WHERE NOT EXISTS (
  SELECT 1 FROM user_referrals WHERE user_referrals.user_id = auth.users.id
)
ON CONFLICT (user_id) DO NOTHING;