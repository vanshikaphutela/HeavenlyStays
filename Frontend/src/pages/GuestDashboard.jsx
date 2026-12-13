import React, { useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { Calendar, Award, Clock, User, MapPin, Phone, Mail } from 'lucide-react';
import { Link } from 'react-router-dom';
import stay1 from '../assets/stay1.png';
import { apiRequest } from '../context/AuthContext';

const GuestDashboard = () => {
    const { user, token } = useAuth();
    const [bookings, setBookings] = useState([]);
    const [bookingError, setBookingError] = useState('');
    useEffect(() => { if (token) apiRequest('/api/bookings/mine', { token }).then(({ bookings: items }) => setBookings(items)).catch((error) => setBookingError(error.message)); }, [token]);

    if (!user) return <p>Loading...</p>;

    return (
        <div className="pt-24 pb-12 bg-[#FDFCF8] min-h-screen">
            <div className="container mx-auto px-6">
                <div className="mb-10">
                    <h1 className="text-4xl font-serif font-bold text-green-950 mb-2">Welcome Back, {user.name}</h1>
                    <p className="text-gray-600">Here's a summary of your travel journey.</p>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 mb-10">
                    {/* Profile Card */}
                    <div className="lg:col-span-1 bg-white p-6 rounded-2xl shadow-sm border border-gray-100 relative group">
                        <div className="flex justify-between items-start mb-4">
                            <h2 className="text-xl font-serif font-bold text-green-900 flex items-center gap-2">
                                <User size={20} /> My Profile
                            </h2>
                            <Link to="/complete-profile" className="text-xs text-green-800 font-bold hover:underline bg-green-50 px-3 py-1 rounded-full border border-green-100">
                                Edit
                            </Link>
                        </div>
                        <div className="space-y-4">
                            <div className="flex items-start gap-3">
                                <Mail size={16} className="text-gray-400 mt-1" />
                                <div>
                                    <p className="text-xs text-gray-500 uppercase tracking-wide">Email</p>
                                    <p className="text-gray-900 font-medium">{user.email}</p>
                                </div>
                            </div>
                            <div className="flex items-start gap-3">
                                <Phone size={16} className="text-gray-400 mt-1" />
                                <div>
                                    <p className="text-xs text-gray-500 uppercase tracking-wide">Mobile</p>
                                    <p className="text-gray-900 font-medium">{user.phone || 'N/A'}</p>
                                </div>
                            </div>
                            <div className="flex items-start gap-3">
                                <MapPin size={16} className="text-gray-400 mt-1" />
                                <div>
                                    <p className="text-xs text-gray-500 uppercase tracking-wide">Address</p>
                                    <p className="text-gray-900 font-medium text-wrap break-words">{user.address || 'N/A'}</p>
                                </div>
                            </div>
                            <div className="pt-4 border-t border-gray-50">
                                <p className="text-xs text-gray-400">Member since {user.memberSince || 'N/A'}</p>
                            </div>
                        </div>
                    </div>

                    {/* Rewards Section */}
                    <div className="lg:col-span-2 bg-gradient-to-r from-green-900 to-green-800 rounded-2xl p-8 text-white flex items-center justify-between shadow-lg">
                        <div>
                            <h2 className="text-2xl font-serif mb-1">Your Rewards</h2>
                            <p className="text-green-100/80">Earn points on every stay</p>
                        </div>
                        <div className="flex items-center gap-3">
                            <Award size={40} className="text-yellow-400" />
                            <span className="text-4xl font-bold">{user.rewards || 0}</span>
                            <span className="text-sm opacity-80">pts</span>
                        </div>
                    </div>
                </div>

                <h2 className="text-2xl font-serif font-bold text-green-900 mb-6 flex items-center gap-2">
                    <Calendar size={24} /> Upcoming Bookings
                </h2>

                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 mb-12">
                    {bookings.length > 0 ? bookings.map(booking => (
                        <div key={booking._id} className="bg-white rounded-2xl overflow-hidden shadow-sm border border-gray-100">
                            <img src={booking.property?.images?.[0]?.url || stay1} alt={booking.property?.title} className="w-full h-48 object-cover" />
                            <div className="p-6">
                                <span className="inline-block px-3 py-1 bg-green-100 text-green-800 text-xs font-bold rounded-full mb-3">{booking.status}</span>
                                <h3 className="text-xl font-bold text-gray-900 mb-2">{booking.property?.title || 'Property unavailable'}</h3>
                                <p className="text-gray-500 text-sm flex items-center gap-1">
                                    <Clock size={14} /> {new Date(booking.checkIn).toLocaleDateString()} – {new Date(booking.checkOut).toLocaleDateString()}
                                </p>
                                <p className="text-sm text-gray-600 mt-2">{booking.guests} guests · Total ₹{booking.totalPrice} · Host {booking.host?.name || booking.host?.email}</p>
                            </div>
                        </div>
                    )) : (
                        <p className="text-gray-500">{bookingError || 'No stays booked yet. Explore properties to plan your next trip.'}</p>
                    )}
                </div>

                <h2 className="text-2xl font-serif font-bold text-green-900 mb-6">Past Adventures</h2>
                <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6">
                    {bookings.filter((booking) => new Date(booking.checkOut) < new Date()).length > 0 ? (
                        <table className="w-full text-left">
                            <thead>
                                <tr className="border-b border-gray-100 text-gray-500 text-sm">
                                    <th className="py-3">Property</th>
                                    <th className="py-3">Dates</th>
                                    <th className="py-3">Rating</th>
                                </tr>
                            </thead>
                            <tbody>
                                {bookings.filter((booking) => new Date(booking.checkOut) < new Date()).map(booking => (
                                    <tr key={booking._id} className="border-b border-gray-50 last:border-0 hover:bg-gray-50 transition-colors">
                                        <td className="py-4 font-medium text-gray-900">{booking.property?.title || 'Property unavailable'}</td>
                                        <td className="py-4 text-gray-500">{new Date(booking.checkIn).toLocaleDateString()} – {new Date(booking.checkOut).toLocaleDateString()}</td>
                                        <td className="py-4 text-yellow-500">{booking.status}</td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    ) : (
                        <p className="text-gray-500">No past bookings yet.</p>
                    )}
                </div>
            </div>
        </div>
    );
};

export default GuestDashboard;
