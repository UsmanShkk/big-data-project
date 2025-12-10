import { useState,useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { updateprofile, updatepassword, delprofile } from './../api';
import { authcustomer } from './../api';

export default function UpdateProfile() {
  const navigate = useNavigate();
  const [isAuthChecked, setIsAuthChecked] = useState(false);

  // Profile form state
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');

  // Password form state
  const [oldPassword, setOldPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');

  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState('');

  useEffect(() => {
    const checkAuth = async () => {
      try {
        const res = await authcustomer();
        if (!res.data.success || res.data.user?.role !== 'Customer') {
          navigate('/login');
        } else {
          setIsAuthChecked(true);
          
        }
      } catch (err) {
        navigate('/login');
      }
    };

    checkAuth();
  }, [navigate]);

  if (!isAuthChecked) {
    return (
      <div className="flex items-center justify-center h-screen">
        <p className="text-lg font-medium text-gray-600">Checking authentication...</p>
      </div>
    );
  }
  // Update name/email
  const handleProfileUpdate = async (e) => {
    e.preventDefault();
    setLoading(true);
    setMessage('');

    try {
      const payload = {};
      if (name.trim()) payload.name = name;
      if (email.trim()) payload.email = email;

      if (Object.keys(payload).length === 0) {
        setMessage('Please provide at least one field to update.');
        setLoading(false);
        return;
      }

      const res = await updateprofile(payload);
      setMessage('Profile updated successfully.');
      setName('');
      setEmail('');
    } catch (err) {
      setMessage(err.response?.data?.message || 'Error updating profile.');
    } finally {
      setLoading(false);
    }
  };

  // Update password
  const handlePasswordUpdate = async (e) => {
    e.preventDefault();
    setLoading(true);
    setMessage('');

    try {
      if (!oldPassword.trim() || !newPassword.trim()) {
        setMessage('Please provide both old and new passwords.');
        setLoading(false);
        return;
      }

      await updatepassword({ oldPassword, newPassword });
      setMessage('Password updated successfully.');
      setOldPassword('');
      setNewPassword('');
    } catch (err) {
      setMessage(err.response?.data?.message || 'Error updating password.');
    } finally {
      setLoading(false);
    }
  };

  // Delete account
  const handleDeleteAccount = async () => {
    if (!window.confirm('Are you sure you want to delete your account? This action cannot be undone.')) {
      return;
    }

    setLoading(true);
    setMessage('');

    try {
      await delprofile();
      setMessage('Account deleted. Redirecting...');
      setTimeout(() => {
        navigate('/login');
      }, 1500);
    } catch (err) {
      setMessage(err.response?.data?.message || 'Error deleting account.');
    } finally {
      setLoading(false);
    }
  };

  return (

    <div className="max-w-xl mx-auto p-6">
    {/* Back to Home Button */}
    <button
      onClick={() => navigate('/customer-panel')}
      className="mb-4 px-4 py-2 bg-gray-200 hover:bg-gray-300 rounded"
    >
      ← Back to panel
    </button>
    
      <h1 className="text-2xl font-bold mb-6 text-green-600">Update Profile</h1>

      {message && (
        <div className="mb-4 p-3 bg-gray-100 border rounded text-sm text-gray-700">
          {message}
        </div>
      )}

      {/* Update Profile Form */}
      <form onSubmit={handleProfileUpdate} className="mb-8 space-y-4">
        <h2 className="text-lg font-semibold">Change Name or Email</h2>
        <input
          type="text"
          placeholder="New name (optional)"
          value={name}
          onChange={(e) => setName(e.target.value)}
          className="w-full border p-2 rounded"
        />
        <input
          type="email"
          placeholder="New email (optional)"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          className="w-full border p-2 rounded"
        />
        <button
          type="submit"
          disabled={loading}
          className="bg-green-600 text-white px-4 py-2 rounded hover:bg-green-700"
        >
          {loading ? 'Updating...' : 'Update Profile'}
        </button>
      </form>

      {/* Update Password Form */}
      <form onSubmit={handlePasswordUpdate} className="mb-8 space-y-4">
        <h2 className="text-lg font-semibold">Change Password</h2>
        <input
          type="password"
          placeholder="Old password"
          value={oldPassword}
          onChange={(e) => setOldPassword(e.target.value)}
          className="w-full border p-2 rounded"
        />
        <input
          type="password"
          placeholder="New password"
          value={newPassword}
          onChange={(e) => setNewPassword(e.target.value)}
          className="w-full border p-2 rounded"
        />
        <button
          type="submit"
          disabled={loading}
          className="bg-blue-600 text-white px-4 py-2 rounded hover:bg-blue-700"
        >
          {loading ? 'Updating...' : 'Update Password'}
        </button>
      </form>

      {/* Delete Account */}
      <div className="border-t pt-4">
        <h2 className="text-lg font-semibold text-red-600">Danger Zone</h2>
        <button
          onClick={handleDeleteAccount}
          disabled={loading}
          className="mt-2 bg-red-600 text-white px-4 py-2 rounded hover:bg-red-700"
        >
          {loading ? 'Processing...' : 'Delete Account'}
        </button>
      </div>
    </div>
  );
}
