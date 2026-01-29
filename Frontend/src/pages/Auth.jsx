import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { Mail, ArrowRight, Lock, CheckCircle } from 'lucide-react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import stay1 from '../assets/stay1.png'; // Reusing assets for background

const AuthLayout = ({ children, title, subtitle }) => (
    <div className="min-h-screen flex items-center justify-center bg-[#FDFCF8] p-4 relative overflow-hidden">
        {/* Background Decor */}
        <div className="absolute top-0 left-0 w-full h-full opacity-10 pointer-events-none">
            <img src={stay1} className="w-full h-full object-cover blur-sm" alt="bg" />
        </div>

        <motion.div
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            className="bg-white p-8 md:p-12 rounded-3xl shadow-2xl w-full max-w-md relative z-10 border border-green-50"
        >
            <div className="text-center mb-8">
                <h2 className="text-3xl font-serif font-bold text-green-950 mb-2">{title}</h2>
                <p className="text-gray-500">{subtitle}</p>
            </div>
            {children}
        </motion.div>
    </div>
);

export const Login = () => {
    const [step, setStep] = useState(0); // 0: Role Selection, 1: Email, 2: OTP
    const [role, setRole] = useState('guest');
    const [email, setEmail] = useState('');
    const [otp, setOtp] = useState('');
    const { login } = useAuth();
    const navigate = useNavigate();

    const handleRoleSelect = (selectedRole) => {
        setRole(selectedRole);
        setStep(1);
    };

    const handleEmailSubmit = (e) => {
        e.preventDefault();
        if (email) setStep(2);
    };

    const handleOtpSubmit = async (e) => {
        e.preventDefault();
        if (otp === '1234') { // Mock OTP
            try {
                const user = await login(email);
                navigate(user.role === 'host' ? '/host-dashboard' : '/guest-dashboard');
            } catch (error) {
                alert(error); // "User not found"
            }
        } else {
            alert('Invalid OTP (Hint: 1234)');
        }
    };

    return (
        <AuthLayout title={step === 0 ? "Join Us" : "Welcome Back"} subtitle="Sign in to access your heavenly stays">
            {step === 0 && (
                <div className="space-y-4">
                    <button onClick={() => handleRoleSelect('guest')} className="w-full flex items-center justify-between p-4 border border-gray-200 rounded-xl hover:border-green-600 hover:bg-green-50 transition-all group">
                        <div className="text-left">
                            <h3 className="font-bold text-green-950">I am a Guest</h3>
                            <p className="text-sm text-gray-500">I want to book a stay</p>
                        </div>
                        <ArrowRight className="text-gray-300 group-hover:text-green-600" />
                    </button>
                    <button onClick={() => handleRoleSelect('host')} className="w-full flex items-center justify-between p-4 border border-gray-200 rounded-xl hover:border-green-600 hover:bg-green-50 transition-all group">
                        <div className="text-left">
                            <h3 className="font-bold text-green-950">I am a Host</h3>
                            <p className="text-sm text-gray-500">I want to list my property</p>
                        </div>
                        <ArrowRight className="text-gray-300 group-hover:text-green-600" />
                    </button>
                    <div className="text-center text-sm text-gray-500 mt-4">
                        Already have an account? <span onClick={() => setStep(1)} className="text-green-800 font-semibold hover:underline cursor-pointer">Log In directly</span>
                    </div>
                </div>
            )}

            {step === 1 && (
                <form onSubmit={handleEmailSubmit} className="space-y-6">
                    <div className="space-y-2">
                        <label className="text-sm font-medium text-green-900 ml-1">Email Address ({role})</label>
                        <div className="relative">
                            <Mail className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" size={20} />
                            <input
                                type="email"
                                required
                                value={email}
                                onChange={(e) => setEmail(e.target.value)}
                                className="w-full pl-12 pr-4 py-3 bg-gray-50 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-green-800 transition-all text-gray-800"
                                placeholder="you@example.com"
                            />
                        </div>
                    </div>
                    <button type="submit" className="w-full bg-green-800 text-white py-3 rounded-xl font-medium hover:bg-green-900 transition-all flex items-center justify-center gap-2 group">
                        Send OTP <ArrowRight size={18} className="group-hover:translate-x-1 transition-transform" />
                    </button>
                    <button type="button" onClick={() => setStep(0)} className="w-full text-sm text-gray-500 hover:text-green-800">Back to selection</button>
                </form>
            )}

            {step === 2 && (
                <form onSubmit={handleOtpSubmit} className="space-y-6">
                    <div className="bg-green-50 p-4 rounded-xl flex items-center gap-3 mb-6">
                        <div className="bg-green-100 p-2 rounded-full"><Mail size={16} className="text-green-800" /></div>
                        <div>
                            <p className="text-xs text-green-800 font-medium">Code sent to</p>
                            <p className="text-sm text-green-950 font-bold">{email}</p>
                        </div>
                        <button type="button" onClick={() => setStep(1)} className="ml-auto text-xs text-green-700 underline">Change</button>
                    </div>

                    <div className="space-y-2">
                        <label className="text-sm font-medium text-green-900 ml-1">Verification Code</label>
                        <div className="relative">
                            <Lock className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" size={20} />
                            <input
                                type="text"
                                maxLength="4"
                                required
                                value={otp}
                                onChange={(e) => setOtp(e.target.value)}
                                className="w-full pl-12 pr-4 py-3 bg-gray-50 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-green-800 transition-all text-gray-800 tracking-widest text-lg font-bold"
                                placeholder="0 0 0 0"
                            />
                        </div>
                        <p className="text-xs text-gray-500 ml-1">Enter code: 1234</p>
                    </div>
                    <button type="submit" className="w-full bg-green-800 text-white py-3 rounded-xl font-medium hover:bg-green-900 transition-all flex items-center justify-center gap-2">
                        Verify & Login <CheckCircle size={18} />
                    </button>
                </form>
            )}
        </AuthLayout>
    );
};

export const Signup = () => {
    const [step, setStep] = useState(0); // 0: Role Selection, 1: Email, 2: OTP
    const [role, setRole] = useState('guest');
    const [email, setEmail] = useState('');
    const [otp, setOtp] = useState('');
    const { register } = useAuth();
    const navigate = useNavigate();

    const handleRoleSelect = (selectedRole) => {
        setRole(selectedRole);
        setStep(1);
    };

    const handleEmailSubmit = (e) => {
        e.preventDefault();
        if (email) setStep(2);
    };

    const handleOtpSubmit = async (e) => {
        e.preventDefault();
        if (otp === '1234') { // Mock OTP
            try {
                await register(email, role);
                navigate('/complete-profile'); // Redirect to profile completion for new users
            } catch (error) {
                alert(error); // "User already exists"
                // Optionally redirect to login or show logging in state
            }
        } else {
            alert('Invalid OTP (Hint: 1234)');
        }
    };

    return (
        <AuthLayout title="Create Account" subtitle="Join Heavenly Stays today">
            {step === 0 && (
                <div className="space-y-4">
                    <button onClick={() => handleRoleSelect('guest')} className="w-full flex items-center justify-between p-4 border border-gray-200 rounded-xl hover:border-green-600 hover:bg-green-50 transition-all group">
                        <div className="text-left">
                            <h3 className="font-bold text-green-950">I am a Guest</h3>
                            <p className="text-sm text-gray-500">I want to book a stay</p>
                        </div>
                        <ArrowRight className="text-gray-300 group-hover:text-green-600" />
                    </button>
                    <button onClick={() => handleRoleSelect('host')} className="w-full flex items-center justify-between p-4 border border-gray-200 rounded-xl hover:border-green-600 hover:bg-green-50 transition-all group">
                        <div className="text-left">
                            <h3 className="font-bold text-green-950">I am a Host</h3>
                            <p className="text-sm text-gray-500">I want to list my property</p>
                        </div>
                        <ArrowRight className="text-gray-300 group-hover:text-green-600" />
                    </button>
                    <div className="text-center text-sm text-gray-500 mt-4">
                        Already have an account? <Link to="/login" className="text-green-800 font-semibold hover:underline cursor-pointer">Log In</Link>
                    </div>
                </div>
            )}

            {step === 1 && (
                <form onSubmit={handleEmailSubmit} className="space-y-6">
                    <div className="space-y-2">
                        <label className="text-sm font-medium text-green-900 ml-1">Email Address ({role})</label>
                        <div className="relative">
                            <Mail className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" size={20} />
                            <input
                                type="email"
                                required
                                value={email}
                                onChange={(e) => setEmail(e.target.value)}
                                className="w-full pl-12 pr-4 py-3 bg-gray-50 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-green-800 transition-all text-gray-800"
                                placeholder="you@example.com"
                            />
                        </div>
                    </div>
                    <button type="submit" className="w-full bg-green-800 text-white py-3 rounded-xl font-medium hover:bg-green-900 transition-all flex items-center justify-center gap-2 group">
                        Send OTP <ArrowRight size={18} className="group-hover:translate-x-1 transition-transform" />
                    </button>
                    <button type="button" onClick={() => setStep(0)} className="w-full text-sm text-gray-500 hover:text-green-800">Back to selection</button>
                </form>
            )}

            {step === 2 && (
                <form onSubmit={handleOtpSubmit} className="space-y-6">
                    <div className="bg-green-50 p-4 rounded-xl flex items-center gap-3 mb-6">
                        <div className="bg-green-100 p-2 rounded-full"><Mail size={16} className="text-green-800" /></div>
                        <div>
                            <p className="text-xs text-green-800 font-medium">Code sent to</p>
                            <p className="text-sm text-green-950 font-bold">{email}</p>
                        </div>
                        <button type="button" onClick={() => setStep(1)} className="ml-auto text-xs text-green-700 underline">Change</button>
                    </div>

                    <div className="space-y-2">
                        <label className="text-sm font-medium text-green-900 ml-1">Verification Code</label>
                        <div className="relative">
                            <Lock className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" size={20} />
                            <input
                                type="text"
                                maxLength="4"
                                required
                                value={otp}
                                onChange={(e) => setOtp(e.target.value)}
                                className="w-full pl-12 pr-4 py-3 bg-gray-50 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-green-800 transition-all text-gray-800 tracking-widest text-lg font-bold"
                                placeholder="0 0 0 0"
                            />
                        </div>
                        <p className="text-xs text-gray-500 ml-1">Enter code: 1234</p>
                    </div>
                    <button type="submit" className="w-full bg-green-800 text-white py-3 rounded-xl font-medium hover:bg-green-900 transition-all flex items-center justify-center gap-2">
                        Verify & Complete Profile <CheckCircle size={18} />
                    </button>
                </form>
            )}
        </AuthLayout>
    );
};
