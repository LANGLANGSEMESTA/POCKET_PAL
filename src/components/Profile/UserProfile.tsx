import { useState, useEffect } from 'react';
import { supabase } from '../../lib/supabase';
import { useAuth } from '../../contexts/AuthContext';
import { uploadAvatar, submitAvatarForModeration } from '../../lib/imageUpload';
import { User, Mail, Phone, Calendar, GraduationCap, School, Target, Clock, Save, X, LogOut, Shield, AtSign, Upload, Loader2, Lock, Eye, EyeOff, CheckCircle, AlertCircle, Info } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

interface UserProfileData {
  id: string;
  email: string;
  username: string | null;
  full_name: string | null;
  phone_number: string | null;
  date_of_birth: string | null;
  gender: string | null;
  education_level: string | null;
  school_name: string | null;
  target_university: string | null;
  graduation_year: number | null;
  avatar_url: string | null;
  avatar_status: string;
  timezone: string;
  email_notifications: boolean;
  study_goal_score: number | null;
  daily_study_minutes: number;
  bio: string | null;
  preferred_language: string;
}

interface UserProfileProps {
  onClose: () => void;
  onAdminPanel?: () => void;
}

export function UserProfile({ onClose, onAdminPanel }: UserProfileProps) {
  const { user, signOut } = useAuth();
  const [profile, setProfile] = useState<UserProfileData | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [isAdmin, setIsAdmin] = useState(false);
  const [activeTab, setActiveTab] = useState<'personal' | 'education' | 'preferences' | 'security'>('personal');
  const [usernameError, setUsernameError] = useState<string>('');
  const [uploadingAvatar, setUploadingAvatar] = useState(false);
  const [avatarPreview, setAvatarPreview] = useState<string | null>(null);
  const [showLogoutConfirm, setShowLogoutConfirm] = useState(false);

  console.log('UserProfile rendered - user:', user?.id, 'profile:', profile, 'loading:', loading);

  // Password change states
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [passwordError, setPasswordError] = useState('');
  const [passwordSuccess, setPasswordSuccess] = useState('');
  const [changingPassword, setChangingPassword] = useState(false);

  // Toast notification states
  const [toast, setToast] = useState<{ type: 'success' | 'error' | 'info'; message: string } | null>(null);

  useEffect(() => {
    loadProfile();
    checkAdminStatus();
  }, [user]);

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => {
        setToast(null);
      }, 4000);
      return () => clearTimeout(timer);
    }
  }, [toast]);

  const showToast = (type: 'success' | 'error' | 'info', message: string) => {
    setToast({ type, message });
  };

  const checkAdminStatus = async () => {
    if (!user) return;
    const { data } = await supabase
  .from('admin_users')
  .select('user_id')
  .eq('user_id', user.id)
  .maybeSingle();
    setIsAdmin(!!data);
  };

  const loadProfile = async () => {
    if (!user) {
      console.log('loadProfile: No user found');
      return;
    }

    console.log('loadProfile: Loading profile for user', user.id);

    const { data, error } = await supabase
      .from('user_profiles')
      .select('*')
      .eq('id', user.id)
      .single();

    console.log('loadProfile result:', { data, error });

    if (error) {
      console.error('Error loading profile:', error);
      // Create a default profile if it doesn't exist
      setProfile({
        id: user.id,
        email: user.email || '',
        username: null,
        full_name: user.user_metadata?.full_name || null,
        phone_number: null,
        date_of_birth: null,
        gender: null,
        education_level: null,
        school_name: null,
        target_university: null,
        graduation_year: null,
        avatar_url: null,
        avatar_status: 'none',
        timezone: 'Asia/Jakarta',
        email_notifications: true,
        study_goal_score: null,
        daily_study_minutes: 30,
        bio: null,
        preferred_language: 'en',
      });
    } else {
      console.log('Setting profile data:', data);
      setProfile(data);
    }
    setLoading(false);
  };

  const validateUsername = (username: string): boolean => {
    if (!username) {
      setUsernameError('');
      return true;
    }

    const usernameRegex = /^[a-z0-9_]{3,20}$/;
    if (!usernameRegex.test(username)) {
      setUsernameError('Username must be 3-20 characters, lowercase letters, numbers, and underscores only');
      return false;
    }

    setUsernameError('');
    return true;
  };

  const handleUsernameChange = (value: string) => {
    const lowercase = value.toLowerCase();
    setProfile({ ...profile!, username: lowercase });
    validateUsername(lowercase);
  };

  const checkUsernameAvailability = async (username: string): Promise<boolean> => {
    if (!username || !user) return true;

    const { data } = await supabase
      .from('user_profiles')
      .select('id')
      .eq('username', username)
      .neq('id', user.id)
      .maybeSingle();

    if (data) {
      setUsernameError('Username is already taken');
      return false;
    }
    return true;
  };

  const handleSave = async () => {
    if (!user || !profile) return;

    if (usernameError) {
      showToast('error', 'Please fix username errors before saving');
      return;
    }

    if (profile.username && !validateUsername(profile.username)) {
      return;
    }

    if (profile.username && !(await checkUsernameAvailability(profile.username))) {
      return;
    }

    setSaving(true);

    const { error } = await supabase
      .from('user_profiles')
      .update({
        username: profile.username,
        full_name: profile.full_name,
        phone_number: profile.phone_number,
        date_of_birth: profile.date_of_birth,
        gender: profile.gender,
        education_level: profile.education_level,
        school_name: profile.school_name,
        target_university: profile.target_university,
        graduation_year: profile.graduation_year,
        timezone: profile.timezone,
        email_notifications: profile.email_notifications,
        study_goal_score: profile.study_goal_score,
        daily_study_minutes: profile.daily_study_minutes,
        bio: profile.bio,
        preferred_language: profile.preferred_language,
        updated_at: new Date().toISOString(),
      })
      .eq('id', user.id);

    if (error) {
      console.error('Error saving profile:', error);
      if (error.code === '23505') {
        setUsernameError('Username is already taken');
        showToast('error', 'Username is already taken. Please choose another one.');
      } else {
        showToast('error', 'Failed to save profile');
      }
    } else {
      showToast('success', 'Profile saved successfully!');
    }
    setSaving(false);
  };

  const handleAvatarChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !user) return;

    setUploadingAvatar(true);

    const reader = new FileReader();
    reader.onloadend = () => {
      setAvatarPreview(reader.result as string);
    };
    reader.readAsDataURL(file);

    const uploadResult = await uploadAvatar(user.id, file);

    if (uploadResult.success && uploadResult.url) {
      const moderationResult = await submitAvatarForModeration(user.id, uploadResult.url);

      if (moderationResult.success) {
        showToast('success', 'Avatar uploaded successfully! It will be reviewed by our team before appearing on your profile.');
        await loadProfile();
      } else {
        showToast('error', 'Failed to submit avatar for moderation. Please try again.');
      }
    } else {
      showToast('error', uploadResult.error || 'Failed to upload avatar');
      setAvatarPreview(null);
    }

    setUploadingAvatar(false);
  };

  const handleLogout = async () => {
    setShowLogoutConfirm(false);
    await signOut();
  };

  const handleChangePassword = async () => {
    setPasswordError('');
    setPasswordSuccess('');

    // Validation
    if (!newPassword || !confirmPassword) {
      setPasswordError('New password and confirmation are required');
      return;
    }

    if (newPassword.length < 6) {
      setPasswordError('New password must be at least 6 characters');
      return;
    }

    if (newPassword !== confirmPassword) {
      setPasswordError('New passwords do not match');
      return;
    }

    setChangingPassword(true);

    try {
      // Update password directly - Supabase handles this securely
      const { error: updateError } = await supabase.auth.updateUser({
        password: newPassword,
      });

      if (updateError) {
        setPasswordError(updateError.message);
        showToast('error', 'Failed to change password: ' + updateError.message);
      } else {
        // Sign out from all sessions for security
        await supabase.auth.signOut({ scope: 'global' });

        alert('Password changed successfully! For security, you have been logged out from all devices. Please login again with your new password.');
        window.location.href = '/';
      }
    } catch (err) {
      setPasswordError('An error occurred. Please try again.');
      showToast('error', 'An error occurred while changing password.');
    }

    setChangingPassword(false);
  };

  if (loading) {
    return (
      <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
        <div className="bg-white rounded-lg p-8">
          <p className="text-gray-700">Loading profile...</p>
        </div>
      </div>
    );
  }

  if (!profile) {
    return (
      <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
        <div className="bg-white rounded-lg p-8 max-w-md">
          <h3 className="text-lg font-semibold text-red-600 mb-2">Error Loading Profile</h3>
          <p className="text-gray-700 mb-4">Unable to load your profile. Please try again.</p>
          <button
            onClick={onClose}
            className="px-4 py-2 bg-[#C8102E] text-white rounded-md hover:bg-[#8B0000] transition-colors"
          >
            Close
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <motion.div
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        className="bg-white rounded-xl shadow-2xl max-w-4xl w-full max-h-[90vh] overflow-hidden"
      >
        {/* Header */}
        <div className="bg-gradient-to-r from-[#C8102E] to-[#8B0000] text-white p-6">
          <div className="flex justify-between items-start">
            <div className="flex items-center space-x-4">
              <div className="relative">
                <div className="w-20 h-20 bg-white rounded-full flex items-center justify-center text-[#C8102E] text-3xl font-bold overflow-hidden">
                  {profile.avatar_url && profile.avatar_status === 'approved' ? (
                    <img src={profile.avatar_url} alt="Profile" className="w-full h-full object-cover" />
                  ) : avatarPreview && profile.avatar_status === 'pending' ? (
                    <img src={avatarPreview} alt="Profile preview" className="w-full h-full object-cover opacity-50" />
                  ) : (
                    <span>{profile.full_name?.charAt(0).toUpperCase() || profile.email.charAt(0).toUpperCase()}</span>
                  )}
                </div>
                <label className="absolute bottom-0 right-0 bg-[#D4AF37] text-black p-1.5 rounded-full cursor-pointer hover:bg-[#C4A037] transition-colors">
                  {uploadingAvatar ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <Upload className="w-4 h-4" />
                  )}
                  <input
                    type="file"
                    accept="image/jpeg,image/jpg,image/png,image/webp"
                    onChange={handleAvatarChange}
                    className="hidden"
                    disabled={uploadingAvatar}
                  />
                </label>
                {profile.avatar_status === 'pending' && (
                  <div className="absolute -top-2 -right-2 bg-yellow-500 text-xs text-white px-2 py-0.5 rounded-full">
                    Pending
                  </div>
                )}
                {profile.avatar_status === 'rejected' && (
                  <div className="absolute -top-2 -right-2 bg-red-500 text-xs text-white px-2 py-0.5 rounded-full">
                    Rejected
                  </div>
                )}
              </div>
              <div>
                <h2 className="text-2xl font-bold">{profile.full_name || 'User Profile'}</h2>
                {profile.username && (
                  <p className="text-gray-300 text-sm">@{profile.username}</p>
                )}
                <p className="text-gray-200 text-sm">{profile.email}</p>
                {isAdmin && (
                  <span className="inline-flex items-center mt-1 px-2 py-1 bg-yellow-400 text-yellow-900 rounded text-xs font-semibold">
                    <Shield className="w-3 h-3 mr-1" />
                    Admin
                  </span>
                )}
              </div>
            </div>
            <button
              onClick={onClose}
              className="text-white hover:text-gray-200 transition-colors"
            >
              <X className="w-6 h-6" />
            </button>
          </div>
        </div>

        {/* Tabs */}
        <div className="border-b border-gray-200">
          <div className="flex">
            <button
              onClick={() => setActiveTab('personal')}
              className={`flex-1 px-6 py-3 font-semibold transition-colors ${
                activeTab === 'personal'
                  ? 'bg-white text-[#C8102E] border-b-2 border-[#C8102E]'
                  : 'bg-gray-50 text-gray-600 hover:bg-gray-100'
              }`}
            >
              Personal Info
            </button>
            <button
              onClick={() => setActiveTab('education')}
              className={`flex-1 px-6 py-3 font-semibold transition-colors ${
                activeTab === 'education'
                  ? 'bg-white text-[#C8102E] border-b-2 border-[#C8102E]'
                  : 'bg-gray-50 text-gray-600 hover:bg-gray-100'
              }`}
            >
              Education
            </button>
            <button
              onClick={() => setActiveTab('preferences')}
              className={`flex-1 px-6 py-3 font-semibold transition-colors ${
                activeTab === 'preferences'
                  ? 'bg-white text-[#C8102E] border-b-2 border-[#C8102E]'
                  : 'bg-gray-50 text-gray-600 hover:bg-gray-100'
              }`}
            >
              Study Preferences
            </button>
            <button
              onClick={() => setActiveTab('security')}
              className={`flex-1 px-6 py-3 font-semibold transition-colors ${
                activeTab === 'security'
                  ? 'bg-white text-[#C8102E] border-b-2 border-[#C8102E]'
                  : 'bg-gray-50 text-gray-600 hover:bg-gray-100'
              }`}
            >
              Security
            </button>
          </div>
        </div>

        {/* Content */}
        <div className="p-6 overflow-y-auto max-h-[calc(90vh-300px)]">
          {activeTab === 'personal' && (
            <div className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    <AtSign className="inline-block w-4 h-4 mr-1" />
                    Username
                  </label>
                  <input
                    type="text"
                    value={profile.username || ''}
                    onChange={(e) => handleUsernameChange(e.target.value)}
                    className={`w-full px-3 py-2 border rounded-md focus:outline-none focus:ring-2 ${
                      usernameError
                        ? 'border-red-500 focus:ring-red-500'
                        : 'border-gray-300 focus:ring-[#C8102E]'
                    }`}
                    placeholder="username_123"
                  />
                  {usernameError && (
                    <p className="text-xs text-red-600 mt-1">{usernameError}</p>
                  )}
                  {!usernameError && profile.username && (
                    <p className="text-xs text-green-600 mt-1">Username looks good!</p>
                  )}
                  <p className="text-xs text-gray-500 mt-1">3-20 chars, lowercase, numbers, underscore only</p>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    <User className="inline-block w-4 h-4 mr-1" />
                    Full Name
                  </label>
                  <input
                    type="text"
                    value={profile.full_name || ''}
                    onChange={(e) => setProfile({ ...profile, full_name: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-[#C8102E]"
                    placeholder="Enter your full name"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    <Mail className="inline-block w-4 h-4 mr-1" />
                    Email
                  </label>
                  <input
                    type="email"
                    value={profile.email}
                    disabled
                    className="w-full px-3 py-2 border border-gray-300 rounded-md bg-gray-100 text-gray-600"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    <Phone className="inline-block w-4 h-4 mr-1" />
                    Phone Number
                  </label>
                  <input
                    type="tel"
                    value={profile.phone_number || ''}
                    onChange={(e) => setProfile({ ...profile, phone_number: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-[#C8102E]"
                    placeholder="+62 812-3456-7890"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    <Calendar className="inline-block w-4 h-4 mr-1" />
                    Date of Birth
                  </label>
                  <input
                    type="date"
                    value={profile.date_of_birth || ''}
                    onChange={(e) => setProfile({ ...profile, date_of_birth: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-[#C8102E]"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Gender
                  </label>
                  <select
                    value={profile.gender || ''}
                    onChange={(e) => setProfile({ ...profile, gender: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-[#C8102E]"
                  >
                    <option value="">Select gender</option>
                    <option value="male">Male</option>
                    <option value="female">Female</option>
                    <option value="other">Other</option>
                    <option value="prefer_not_to_say">Prefer not to say</option>
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Preferred Language
                  </label>
                  <select
                    value={profile.preferred_language || 'en'}
                    onChange={(e) => setProfile({ ...profile, preferred_language: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-[#C8102E]"
                  >
                    <option value="en">English</option>
                    <option value="id">Bahasa Indonesia</option>
                    <option value="zh">中文 (Chinese)</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Bio / About Me
                </label>
                <textarea
                  value={profile.bio || ''}
                  onChange={(e) => setProfile({ ...profile, bio: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-[#C8102E]"
                  rows={3}
                  placeholder="Tell us about yourself..."
                />
              </div>
            </div>
          )}

          {activeTab === 'education' && (
            <div className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    <GraduationCap className="inline-block w-4 h-4 mr-1" />
                    Education Level
                  </label>
                  <select
                    value={profile.education_level || ''}
                    onChange={(e) => setProfile({ ...profile, education_level: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-[#C8102E]"
                  >
                    <option value="">Select level</option>
                    <option value="sma">SMA / High School</option>
                    <option value="kuliah">University Student</option>
                    <option value="lulus">Graduate</option>
                    <option value="other">Other</option>
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    <School className="inline-block w-4 h-4 mr-1" />
                    School / University Name
                  </label>
                  <input
                    type="text"
                    value={profile.school_name || ''}
                    onChange={(e) => setProfile({ ...profile, school_name: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-[#C8102E]"
                    placeholder="e.g., SMA Negeri 1 Jakarta"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    <Target className="inline-block w-4 h-4 mr-1" />
                    Target University (for CSCA)
                  </label>
                  <input
                    type="text"
                    value={profile.target_university || ''}
                    onChange={(e) => setProfile({ ...profile, target_university: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-[#C8102E]"
                    placeholder="e.g., Tsinghua University"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    <Calendar className="inline-block w-4 h-4 mr-1" />
                    Expected Graduation Year
                  </label>
                  <input
                    type="number"
                    value={profile.graduation_year || ''}
                    onChange={(e) => setProfile({ ...profile, graduation_year: parseInt(e.target.value) || null })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-[#C8102E]"
                    placeholder="2025"
                    min="2024"
                    max="2035"
                  />
                </div>
              </div>
            </div>
          )}

          {activeTab === 'preferences' && (
            <div className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    <Target className="inline-block w-4 h-4 mr-1" />
                    Study Goal Score (CSCA)
                  </label>
                  <input
                    type="number"
                    value={profile.study_goal_score || ''}
                    onChange={(e) => setProfile({ ...profile, study_goal_score: parseInt(e.target.value) || null })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-[#C8102E]"
                    placeholder="e.g., 85"
                    min="0"
                    max="100"
                  />
                  <p className="text-xs text-gray-500 mt-1">Target score (0-100)</p>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    <Clock className="inline-block w-4 h-4 mr-1" />
                    Daily Study Goal (minutes)
                  </label>
                  <input
                    type="number"
                    value={profile.daily_study_minutes || 30}
                    onChange={(e) => setProfile({ ...profile, daily_study_minutes: parseInt(e.target.value) || 30 })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-[#C8102E]"
                    placeholder="30"
                    min="0"
                    step="15"
                  />
                  <p className="text-xs text-gray-500 mt-1">How long you plan to study daily</p>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Timezone
                  </label>
                  <select
                    value={profile.timezone}
                    onChange={(e) => setProfile({ ...profile, timezone: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-[#C8102E]"
                  >
                    <option value="Asia/Jakarta">WIB - Jakarta</option>
                    <option value="Asia/Makassar">WITA - Makassar</option>
                    <option value="Asia/Jayapura">WIT - Jayapura</option>
                    <option value="Asia/Singapore">Singapore</option>
                    <option value="Asia/Shanghai">China Standard Time</option>
                  </select>
                </div>

                <div className="flex items-center">
                  <label className="flex items-center cursor-pointer">
                    <input
                      type="checkbox"
                      checked={profile.email_notifications}
                      onChange={(e) => setProfile({ ...profile, email_notifications: e.target.checked })}
                      className="mr-2 w-4 h-4 text-[#C8102E] focus:ring-[#C8102E]"
                    />
                    <span className="text-sm font-medium text-gray-700">
                      Enable Email Notifications
                    </span>
                  </label>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'security' && (
            <div className="space-y-6">
              <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 mb-6">
                <div className="flex items-start">
                  <Lock className="w-5 h-5 text-blue-600 mt-0.5 mr-3 flex-shrink-0" />
                  <div>
                    <h3 className="font-semibold text-blue-900 mb-1">Change Your Password</h3>
                    <p className="text-sm text-blue-700">
                      Enter your new password below. Your password will be updated immediately and you'll need to use it the next time you log in.
                    </p>
                  </div>
                </div>
              </div>

              {passwordError && (
                <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded">
                  {passwordError}
                </div>
              )}

              {passwordSuccess && (
                <div className="bg-green-50 border border-green-200 text-green-700 px-4 py-3 rounded">
                  {passwordSuccess}
                </div>
              )}

              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    New Password
                  </label>
                  <div className="relative">
                    <Lock className="absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-gray-400" />
                    <input
                      type={showNewPassword ? 'text' : 'password'}
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
                      className="w-full pl-10 pr-12 py-3 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-[#C8102E]"
                      placeholder="Enter new password (min. 6 characters)"
                    />
                    <button
                      type="button"
                      onClick={() => setShowNewPassword(!showNewPassword)}
                      className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-500 hover:text-gray-700"
                    >
                      {showNewPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                    </button>
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Confirm New Password
                  </label>
                  <div className="relative">
                    <Lock className="absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-gray-400" />
                    <input
                      type={showConfirmPassword ? 'text' : 'password'}
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      className="w-full pl-10 pr-12 py-3 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-[#C8102E]"
                      placeholder="Confirm new password"
                    />
                    <button
                      type="button"
                      onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                      className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-500 hover:text-gray-700"
                    >
                      {showConfirmPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                    </button>
                  </div>
                </div>

                <button
                  onClick={handleChangePassword}
                  disabled={changingPassword || !newPassword || !confirmPassword}
                  className="w-full px-6 py-3 bg-[#C8102E] text-white rounded-md hover:bg-[#8B0000] transition-colors font-semibold disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {changingPassword ? 'Changing Password...' : 'Change Password'}
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Footer Actions */}
        <div className="border-t border-gray-200 p-6 bg-gray-50">
          <div className="flex flex-wrap justify-between items-center gap-4">
            <div className="flex gap-2">
              {isAdmin && onAdminPanel && (
                <button
                  onClick={onAdminPanel}
                  className="px-4 py-2 bg-yellow-500 text-white rounded-md hover:bg-yellow-600 transition-colors flex items-center"
                >
                  <Shield className="w-4 h-4 mr-2" />
                  Admin Panel
                </button>
              )}
              <button
                onClick={() => setShowLogoutConfirm(true)}
                className="px-4 py-2 bg-gray-600 text-white rounded-md hover:bg-gray-700 transition-colors flex items-center"
              >
                <LogOut className="w-4 h-4 mr-2" />
                Sign Out
              </button>
            </div>

            <div className="flex gap-2">
              <button
                onClick={onClose}
                className="px-6 py-2 bg-gray-200 text-gray-700 rounded-md hover:bg-gray-300 transition-colors flex items-center"
              >
                <X className="w-4 h-4 mr-2" />
                Cancel
              </button>
              <button
                onClick={handleSave}
                disabled={saving}
                className="px-6 py-2 bg-[#C8102E] text-white rounded-md hover:bg-[#8B0000] transition-colors flex items-center disabled:opacity-50"
              >
                <Save className="w-4 h-4 mr-2" />
                {saving ? 'Saving...' : 'Save Changes'}
              </button>
            </div>
          </div>
        </div>
      </motion.div>

      {/* Logout Confirmation Modal */}
      {showLogoutConfirm && (
        <div className="fixed inset-0 bg-black bg-opacity-60 flex items-center justify-center z-50">
          <motion.div
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            className="bg-white rounded-xl shadow-2xl p-6 max-w-md w-full mx-4"
          >
            <div className="text-center">
              <div className="mx-auto flex items-center justify-center h-12 w-12 rounded-full bg-red-100 mb-4">
                <LogOut className="h-6 w-6 text-red-600" />
              </div>
              <h3 className="text-lg font-semibold text-gray-900 mb-2">
                Sign Out
              </h3>
              <p className="text-sm text-gray-600 mb-6">
                Are you sure you want to sign out? You'll need to log in again to access your account.
              </p>
              <div className="flex gap-3">
                <button
                  onClick={() => setShowLogoutConfirm(false)}
                  className="flex-1 px-4 py-2 bg-gray-200 text-gray-700 rounded-lg hover:bg-gray-300 transition-colors font-medium"
                >
                  Cancel
                </button>
                <button
                  onClick={handleLogout}
                  className="flex-1 px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors font-medium"
                >
                  Sign Out
                </button>
              </div>
            </div>
          </motion.div>
        </div>
      )}

      {/* Toast Notification */}
      <AnimatePresence>
        {toast && (
          <motion.div
            initial={{ opacity: 0, y: -50 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -50 }}
            className="fixed top-4 right-4 z-[100] max-w-md"
          >
            <div
              className={`rounded-lg shadow-2xl p-4 flex items-start space-x-3 ${
                toast.type === 'success'
                  ? 'bg-green-50 border-2 border-green-500'
                  : toast.type === 'error'
                  ? 'bg-red-50 border-2 border-red-500'
                  : 'bg-blue-50 border-2 border-blue-500'
              }`}
            >
              {toast.type === 'success' && (
                <CheckCircle className="w-6 h-6 text-green-600 flex-shrink-0" />
              )}
              {toast.type === 'error' && (
                <AlertCircle className="w-6 h-6 text-red-600 flex-shrink-0" />
              )}
              {toast.type === 'info' && (
                <Info className="w-6 h-6 text-blue-600 flex-shrink-0" />
              )}
              <div className="flex-1">
                <p
                  className={`text-sm font-medium ${
                    toast.type === 'success'
                      ? 'text-green-900'
                      : toast.type === 'error'
                      ? 'text-red-900'
                      : 'text-blue-900'
                  }`}
                >
                  {toast.message}
                </p>
              </div>
              <button
                onClick={() => setToast(null)}
                className={`flex-shrink-0 ${
                  toast.type === 'success'
                    ? 'text-green-600 hover:text-green-800'
                    : toast.type === 'error'
                    ? 'text-red-600 hover:text-red-800'
                    : 'text-blue-600 hover:text-blue-800'
                }`}
              >
                <X className="w-5 h-5" />
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

export default UserProfile;
