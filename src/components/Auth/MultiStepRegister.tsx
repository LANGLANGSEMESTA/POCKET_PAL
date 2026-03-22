import { useState, useEffect } from 'react';
import { useAuth } from '../../contexts/AuthContext';
import { applyReferralCode, validateReferralCode } from '../../lib/referral';
import { uploadAvatar, submitAvatarForModeration } from '../../lib/imageUpload';
import { motion, AnimatePresence } from 'framer-motion';
import {
  GraduationCap,
  Lock,
  Mail,
  User,
  Gift,
  Phone,
  Calendar,
  School,
  Target,
  Upload,
  CheckCircle,
  AlertCircle,
  Loader2,
  Eye,
  EyeOff
} from 'lucide-react';

interface MultiStepRegisterProps {
  onToggleMode: () => void;
}

interface RegistrationData {
  email: string;
  password: string;
  fullName: string;
  referralCode: string;
  phoneNumber?: string;
  dateOfBirth?: string;
  gender?: string;
  educationLevel?: string;
  schoolName?: string;
  targetUniversity?: string;
  graduationYear?: number;
  avatar?: File;
}

export function MultiStepRegister({ onToggleMode }: MultiStepRegisterProps) {
  const [step, setStep] = useState(1);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [avatarPreview, setAvatarPreview] = useState<string | null>(null);
  const { signUp } = useAuth();

  const [formData, setFormData] = useState<RegistrationData>({
    email: '',
    password: '',
    fullName: '',
    referralCode: ''
  });

  const [confirmPassword, setConfirmPassword] = useState('');
  const [referralCodeValid, setReferralCodeValid] = useState<boolean | null>(null);

  useEffect(() => {
    const urlParams = new URLSearchParams(window.location.search);
    const refCode = urlParams.get('ref');
    if (refCode) {
      setFormData(prev => ({ ...prev, referralCode: refCode.toUpperCase() }));
      validateCode(refCode);
    }
  }, []);

  const validateCode = async (code: string) => {
    if (!code || code.length !== 8) {
      setReferralCodeValid(null);
      return;
    }
    const isValid = await validateReferralCode(code);
    setReferralCodeValid(isValid);
  };

  const handleAvatarChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setFormData(prev => ({ ...prev, avatar: file }));
      const reader = new FileReader();
      reader.onloadend = () => {
        setAvatarPreview(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleNextStep = () => {
    setError('');

    if (step === 1) {
      if (!formData.email || !formData.password || !formData.fullName) {
        setError('Please fill in all required fields');
        return;
      }
      if (formData.password !== confirmPassword) {
        setError('Passwords do not match');
        return;
      }
      if (formData.password.length < 6) {
        setError('Password must be at least 6 characters');
        return;
      }
    }

    setStep(step + 1);
  };

  const handlePrevStep = () => {
    setError('');
    setStep(step - 1);
  };

  const handleSkipStep = () => {
    setError('');
    setStep(step + 1);
  };

  const handleSubmit = async () => {
    setError('');
    setLoading(true);

    try {
      const { error: signUpError, data } = await signUp(
        formData.email,
        formData.password,
        formData.fullName
      );

      if (signUpError) {
        setError(signUpError.message);
        setLoading(false);
        return;
      }

      if (data?.user) {
        const updateData: any = {};

        if (formData.phoneNumber) updateData.phone_number = formData.phoneNumber;
        if (formData.dateOfBirth) updateData.date_of_birth = formData.dateOfBirth;
        if (formData.gender) updateData.gender = formData.gender;
        if (formData.educationLevel) updateData.education_level = formData.educationLevel;
        if (formData.schoolName) updateData.school_name = formData.schoolName;
        if (formData.targetUniversity) updateData.target_university = formData.targetUniversity;
        if (formData.graduationYear) updateData.graduation_year = formData.graduationYear;

        if (Object.keys(updateData).length > 0) {
          const supabase = (await import('../../lib/supabase')).supabase;
          await supabase
            .from('user_profiles')
            .update(updateData)
            .eq('id', data.user.id);
        }

        if (formData.avatar) {
          const uploadResult = await uploadAvatar(data.user.id, formData.avatar);
          if (uploadResult.success && uploadResult.url) {
            await submitAvatarForModeration(data.user.id, uploadResult.url);
          }
        }

        if (formData.referralCode && referralCodeValid) {
          await applyReferralCode(data.user.id, formData.referralCode);
        }
      }

      setLoading(false);
    } catch (err: any) {
      setError(err.message || 'An error occurred during registration');
      setLoading(false);
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="w-full max-w-2xl"
    >
      <div className="bg-white rounded-lg shadow-2xl p-8 border-t-4 border-[#D4AF37]">
        <div className="flex justify-center mb-6">
          <div className="bg-[#C62828] p-4 rounded-full">
            <GraduationCap className="w-12 h-12 text-[#D4AF37]" />
          </div>
        </div>

        <div className="flex items-center justify-center mb-8">
          {[1, 2, 3].map((s) => (
            <div key={s} className="flex items-center">
              <div
                className={`w-10 h-10 rounded-full flex items-center justify-center font-bold ${
                  s === step
                    ? 'bg-[#C62828] text-white'
                    : s < step
                    ? 'bg-green-500 text-white'
                    : 'bg-gray-300 text-gray-600'
                }`}
              >
                {s < step ? <CheckCircle className="w-6 h-6" /> : s}
              </div>
              {s < 3 && (
                <div
                  className={`w-16 h-1 mx-2 ${
                    s < step ? 'bg-green-500' : 'bg-gray-300'
                  }`}
                />
              )}
            </div>
          ))}
        </div>

        {error && (
          <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded mb-4 flex items-center gap-2">
            <AlertCircle className="w-5 h-5 flex-shrink-0" />
            {error}
          </div>
        )}

        <AnimatePresence mode="wait">
          {step === 1 && (
            <Step1
              formData={formData}
              setFormData={setFormData}
              confirmPassword={confirmPassword}
              setConfirmPassword={setConfirmPassword}
              referralCodeValid={referralCodeValid}
              validateCode={validateCode}
              onNext={handleNextStep}
              onToggleMode={onToggleMode}
            />
          )}
          {step === 2 && (
            <Step2
              formData={formData}
              setFormData={setFormData}
              onNext={handleNextStep}
              onPrev={handlePrevStep}
              onSkip={handleSkipStep}
            />
          )}
          {step === 3 && (
            <Step3
              avatarPreview={avatarPreview}
              onAvatarChange={handleAvatarChange}
              onSubmit={handleSubmit}
              onPrev={handlePrevStep}
              onSkip={handleSubmit}
              loading={loading}
            />
          )}
        </AnimatePresence>
      </div>
    </motion.div>
  );
}

function Step1({
  formData,
  setFormData,
  confirmPassword,
  setConfirmPassword,
  referralCodeValid,
  validateCode,
  onNext,
  onToggleMode
}: any) {
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  return (
    <motion.div
      initial={{ opacity: 0, x: 20 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, x: -20 }}
      className="space-y-6"
    >
      <h2 className="text-3xl font-bold text-center text-black mb-2">
        Create Account
      </h2>
      <p className="text-center text-gray-600 mb-6">Step 1: Basic Information</p>

      <div>
        <label className="block text-sm font-semibold text-gray-700 mb-2">
          Full Name
        </label>
        <div className="relative">
          <User className="absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-gray-400" />
          <input
            type="text"
            value={formData.fullName}
            onChange={(e) => setFormData({ ...formData, fullName: e.target.value })}
            className="w-full pl-10 pr-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#C62828] focus:border-transparent"
            placeholder="Zhang Wei"
            required
          />
        </div>
      </div>

      <div>
        <label className="block text-sm font-semibold text-gray-700 mb-2">
          Email Address
        </label>
        <div className="relative">
          <Mail className="absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-gray-400" />
          <input
            type="email"
            value={formData.email}
            onChange={(e) => setFormData({ ...formData, email: e.target.value })}
            className="w-full pl-10 pr-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#C62828] focus:border-transparent"
            placeholder="student@example.com"
            required
          />
        </div>
      </div>

      <div>
        <label className="block text-sm font-semibold text-gray-700 mb-2">
          Password
        </label>
        <div className="relative">
          <Lock className="absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-gray-400" />
          <input
            type={showPassword ? "text" : "password"}
            value={formData.password}
            onChange={(e) => setFormData({ ...formData, password: e.target.value })}
            className="w-full pl-10 pr-12 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#C62828] focus:border-transparent"
            placeholder="••••••••"
            required
          />
          <button
            type="button"
            onClick={() => setShowPassword(!showPassword)}
            className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-400 hover:text-gray-600 transition-colors"
          >
            {showPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
          </button>
        </div>
      </div>

      <div>
        <label className="block text-sm font-semibold text-gray-700 mb-2">
          Confirm Password
        </label>
        <div className="relative">
          <Lock className="absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-gray-400" />
          <input
            type={showConfirmPassword ? "text" : "password"}
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
            className="w-full pl-10 pr-12 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#C62828] focus:border-transparent"
            placeholder="••••••••"
            required
          />
          <button
            type="button"
            onClick={() => setShowConfirmPassword(!showConfirmPassword)}
            className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-400 hover:text-gray-600 transition-colors"
          >
            {showConfirmPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
          </button>
        </div>
      </div>

      <div>
        <label className="block text-sm font-semibold text-gray-700 mb-2">
          Referral Code (Optional)
        </label>
        <div className="relative">
          <Gift className="absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-gray-400" />
          <input
            type="text"
            value={formData.referralCode}
            onChange={(e) => {
              const code = e.target.value.toUpperCase();
              setFormData({ ...formData, referralCode: code });
              validateCode(code);
            }}
            className={`w-full pl-10 pr-4 py-3 border rounded-lg focus:ring-2 focus:ring-[#C62828] focus:border-transparent ${
              referralCodeValid === true
                ? 'border-green-500 bg-green-50'
                : referralCodeValid === false
                ? 'border-red-500 bg-red-50'
                : 'border-gray-300'
            }`}
            placeholder="ABCD1234"
            maxLength={8}
          />
        </div>
        {referralCodeValid === true && (
          <p className="mt-1 text-sm text-green-600">✓ Valid referral code</p>
        )}
        {referralCodeValid === false && (
          <p className="mt-1 text-sm text-red-600">✗ Invalid referral code</p>
        )}
      </div>

      <button
        onClick={onNext}
        className="w-full bg-[#C62828] text-white py-3 rounded-lg font-semibold hover:bg-[#A61F1F] transition-colors"
      >
        Continue
      </button>

      <div className="mt-6 text-center">
        <p className="text-gray-600">
          Already have an account?{' '}
          <button
            onClick={onToggleMode}
            className="text-[#C62828] font-semibold hover:text-[#D4AF37] transition-colors"
          >
            Sign In
          </button>
        </p>
      </div>
    </motion.div>
  );
}

function Step2({ formData, setFormData, onNext, onPrev, onSkip }: any) {
  const currentYear = new Date().getFullYear();
  const years = Array.from({ length: 10 }, (_, i) => currentYear + i);

  return (
    <motion.div
      initial={{ opacity: 0, x: 20 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, x: -20 }}
      className="space-y-6"
    >
      <h2 className="text-3xl font-bold text-center text-black mb-2">
        Personal & Education Info
      </h2>
      <p className="text-center text-gray-600 mb-6">Step 2: Tell us about yourself</p>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div>
          <label className="block text-sm font-semibold text-gray-700 mb-2">
            Phone Number
          </label>
          <div className="relative">
            <Phone className="absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-gray-400" />
            <input
              type="tel"
              value={formData.phoneNumber || ''}
              onChange={(e) => setFormData({ ...formData, phoneNumber: e.target.value })}
              className="w-full pl-10 pr-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#C62828] focus:border-transparent"
              placeholder="+62 812 3456 7890"
            />
          </div>
        </div>

        <div>
          <label className="block text-sm font-semibold text-gray-700 mb-2">
            Date of Birth
          </label>
          <div className="relative">
            <Calendar className="absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-gray-400" />
            <input
              type="date"
              value={formData.dateOfBirth || ''}
              onChange={(e) => setFormData({ ...formData, dateOfBirth: e.target.value })}
              className="w-full pl-10 pr-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#C62828] focus:border-transparent"
            />
          </div>
        </div>
      </div>

      <div>
        <label className="block text-sm font-semibold text-gray-700 mb-2">
          Gender
        </label>
        <select
          value={formData.gender || ''}
          onChange={(e) => setFormData({ ...formData, gender: e.target.value })}
          className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#C62828] focus:border-transparent"
        >
          <option value="">Select Gender</option>
          <option value="male">Male</option>
          <option value="female">Female</option>
          <option value="other">Other</option>
          <option value="prefer_not_to_say">Prefer not to say</option>
        </select>
      </div>

      <div>
        <label className="block text-sm font-semibold text-gray-700 mb-2">
          Education Level
        </label>
        <select
          value={formData.educationLevel || ''}
          onChange={(e) => setFormData({ ...formData, educationLevel: e.target.value })}
          className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#C62828] focus:border-transparent"
        >
          <option value="">Select Education Level</option>
          <option value="sma">SMA (High School)</option>
          <option value="kuliah">Kuliah (University)</option>
          <option value="lulus">Lulus (Graduated)</option>
          <option value="other">Other</option>
        </select>
      </div>

      <div>
        <label className="block text-sm font-semibold text-gray-700 mb-2">
          School / University Name
        </label>
        <div className="relative">
          <School className="absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-gray-400" />
          <input
            type="text"
            value={formData.schoolName || ''}
            onChange={(e) => setFormData({ ...formData, schoolName: e.target.value })}
            className="w-full pl-10 pr-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#C62828] focus:border-transparent"
            placeholder="e.g., SMA Negeri 1 Jakarta"
          />
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div>
          <label className="block text-sm font-semibold text-gray-700 mb-2">
            Target University
          </label>
          <div className="relative">
            <Target className="absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-gray-400" />
            <input
              type="text"
              value={formData.targetUniversity || ''}
              onChange={(e) => setFormData({ ...formData, targetUniversity: e.target.value })}
              className="w-full pl-10 pr-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#C62828] focus:border-transparent"
              placeholder="e.g., Peking University"
            />
          </div>
        </div>

        <div>
          <label className="block text-sm font-semibold text-gray-700 mb-2">
            Graduation Year
          </label>
          <select
            value={formData.graduationYear || ''}
            onChange={(e) => setFormData({ ...formData, graduationYear: parseInt(e.target.value) })}
            className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#C62828] focus:border-transparent"
          >
            <option value="">Select Year</option>
            {years.map((year) => (
              <option key={year} value={year}>
                {year}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="flex gap-4">
        <button
          onClick={onPrev}
          className="flex-1 bg-gray-200 text-gray-700 py-3 rounded-lg font-semibold hover:bg-gray-300 transition-colors"
        >
          Back
        </button>
        <button
          onClick={onSkip}
          className="flex-1 bg-gray-400 text-white py-3 rounded-lg font-semibold hover:bg-gray-500 transition-colors"
        >
          Skip
        </button>
        <button
          onClick={onNext}
          className="flex-1 bg-[#C62828] text-white py-3 rounded-lg font-semibold hover:bg-[#A61F1F] transition-colors"
        >
          Continue
        </button>
      </div>
    </motion.div>
  );
}

function Step3({ avatarPreview, onAvatarChange, onSubmit, onPrev, onSkip, loading }: any) {
  return (
    <motion.div
      initial={{ opacity: 0, x: 20 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, x: -20 }}
      className="space-y-6"
    >
      <h2 className="text-3xl font-bold text-center text-black mb-2">
        Profile Picture
      </h2>
      <p className="text-center text-gray-600 mb-6">Step 3: Upload your avatar (optional)</p>

      <div className="flex flex-col items-center space-y-4">
        <div className="w-40 h-40 rounded-full bg-gray-200 flex items-center justify-center overflow-hidden border-4 border-[#D4AF37]">
          {avatarPreview ? (
            <img src={avatarPreview} alt="Avatar preview" className="w-full h-full object-cover" />
          ) : (
            <User className="w-20 h-20 text-gray-400" />
          )}
        </div>

        <label className="cursor-pointer">
          <div className="flex items-center gap-2 bg-[#D4AF37] text-black px-6 py-3 rounded-lg font-semibold hover:bg-[#C4A037] transition-colors">
            <Upload className="w-5 h-5" />
            Choose Photo
          </div>
          <input
            type="file"
            accept="image/jpeg,image/jpg,image/png,image/webp"
            onChange={onAvatarChange}
            className="hidden"
          />
        </label>

        <div className="text-sm text-gray-600 text-center max-w-md">
          <p className="font-semibold mb-2">Guidelines:</p>
          <ul className="text-left space-y-1">
            <li>• JPG, PNG, or WebP format</li>
            <li>• Max size: 5MB</li>
            <li>• Min dimensions: 200x200px</li>
            <li>• No inappropriate content (violence, nudity, etc.)</li>
            <li>• Your photo will be reviewed before appearing</li>
          </ul>
        </div>
      </div>

      <div className="flex gap-4">
        <button
          onClick={onPrev}
          disabled={loading}
          className="flex-1 bg-gray-200 text-gray-700 py-3 rounded-lg font-semibold hover:bg-gray-300 transition-colors disabled:opacity-50"
        >
          Back
        </button>
        <button
          onClick={onSkip}
          disabled={loading}
          className="flex-1 bg-gray-400 text-white py-3 rounded-lg font-semibold hover:bg-gray-500 transition-colors disabled:opacity-50"
        >
          {loading ? (
            <span className="flex items-center justify-center gap-2">
              <Loader2 className="w-5 h-5 animate-spin" />
              Completing...
            </span>
          ) : (
            'Skip & Finish'
          )}
        </button>
        <button
          onClick={onSubmit}
          disabled={loading}
          className="flex-1 bg-[#C62828] text-white py-3 rounded-lg font-semibold hover:bg-[#A61F1F] transition-colors disabled:opacity-50"
        >
          {loading ? (
            <span className="flex items-center justify-center gap-2">
              <Loader2 className="w-5 h-5 animate-spin" />
              Creating Account...
            </span>
          ) : (
            'Complete Registration'
          )}
        </button>
      </div>
    </motion.div>
  );
}
