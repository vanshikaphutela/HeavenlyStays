import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { useNavigate } from 'react-router-dom';
import { User, Phone, MapPin, Save, ArrowLeft } from 'lucide-react';
import { motion } from 'framer-motion';

const CompleteProfile = () => {
    const { user, updateUser } = useAuth();
    const navigate = useNavigate();

    // If accessing directly without auth, redirect might be handled by ProtectedRoute, 
    // but good to have fallback.
    const [formData, setFormData] = useState({
        name: user?.name || '',
        phone: user?.phone || '',
        address: user?.address || ''
    });

    const handleSubmit = (e) => {
        e.preventDefault();
        updateUser(formData);
        // Navigate back to the appropriate dashboard
        navigate(user.role === 'host' ? '/host-dashboard' : '/guest-dashboard');
    };

    if (!user) return null;

    return (
        <div className="min-h-screen bg-[#FDFCF8] pt-24 pb-12 px-6 flex justify-center">
            <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                className="w-full max-w-2xl"
            >
                <div className="mb-8">
                    <button onClick={() => navigate(-1)} className="flex items-center gap-2 text-gray-500 hover:text-green-800 mb-4 transition-colors">
                        <ArrowLeft size={18} /> Back
                    </button>
                    <h1 className="text-3xl font-serif font-bold text-green-950">Complete Your Profile</h1>
                    <p className="text-gray-500 mt-2">Please tell us a bit more about yourself to get started.</p>
                </div>

                <form onSubmit={handleSubmit} className="bg-white p-8 rounded-3xl shadow-lg border border-gray-100 space-y-6">
                    {/* Name Field */}
                    <div className="space-y-2">
                        <label className="text-sm font-medium text-green-900 ml-1">Full Name</label>
                        <div className="relative">
                            <User className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" size={20} />
                            <input
                                type="text"
                                required
                                value={formData.name}
                                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                                className="w-full pl-12 pr-4 py-3 bg-gray-50 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-green-800 transition-all text-gray-800"
                                placeholder="John Doe"
                            />
                        </div>
                    </div>

                    {/* Phone Field */}
                    <div className="space-y-2">
                        <label className="text-sm font-medium text-green-900 ml-1">Mobile Number</label>
                        <div className="relative">
                            <Phone className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" size={20} />
                            <input
                                type="tel"
                                required
                                value={formData.phone}
                                onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                                className="w-full pl-12 pr-4 py-3 bg-gray-50 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-green-800 transition-all text-gray-800"
                                placeholder="+1 (555) 000-0000"
                            />
                        </div>
                    </div>

                    {/* Address Field */}
                    <div className="space-y-2">
                        <label className="text-sm font-medium text-green-900 ml-1">Address</label>
                        <div className="relative">
                            <MapPin className="absolute left-4 top-3 text-gray-400" size={20} />
                            <textarea
                                required
                                rows="3"
                                value={formData.address}
                                onChange={(e) => setFormData({ ...formData, address: e.target.value })}
                                className="w-full pl-12 pr-4 py-3 bg-gray-50 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-green-800 transition-all text-gray-800 resize-none"
                                placeholder="123 Serenity Lane, Heaven City"
                            />
                        </div>
                    </div>

                    <button type="submit" className="w-full bg-green-800 text-white py-4 rounded-xl font-bold hover:bg-green-900 transition-all flex items-center justify-center gap-2 text-lg shadow-lg hover:shadow-green-900/20">
                        <Save size={20} /> Save Profile
                    </button>
                </form>
            </motion.div>
        </div>
    );
};

export default CompleteProfile;
