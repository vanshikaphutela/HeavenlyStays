import React from 'react';
import { useAuth } from '../context/AuthContext';
import { Home, Star, MessageSquare, Plus, User, Mail, Phone, MapPin } from 'lucide-react';
import { Link } from 'react-router-dom';
import stay1 from '../assets/stay1.png';

const HostDashboard = () => {
    const { user } = useAuth();

    if (!user) return <p>Loading...</p>;

    return (
        <div className="pt-24 pb-12 bg-[#FDFCF8] min-h-screen">
            <div className="container mx-auto px-6">
                <div className="flex flex-col md:flex-row justify-between items-start md:items-end mb-10 gap-4">
                    <div>
                        <h1 className="text-4xl font-serif font-bold text-green-950 mb-2">Host Dashboard</h1>
                        <p className="text-gray-600">Manage your listings and view guest feedback.</p>
                    </div>
                    <button className="flex items-center gap-2 px-6 py-3 bg-green-800 text-white rounded-xl font-medium hover:bg-green-900 transition-all shadow-lg hover:shadow-green-900/20">
                        <Plus size={20} /> List New Property
                    </button>
                </div>

                {/* Profile Section */}
                <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100 mb-10 relative">
                    <div className="flex justify-between items-center mb-4">
                        <h2 className="text-xl font-serif font-bold text-green-900 flex items-center gap-2">
                            <User size={20} /> Host Profile
                        </h2>
                        <Link to="/complete-profile" className="text-xs text-green-800 font-bold hover:underline bg-green-50 px-3 py-1 rounded-full border border-green-100">
                            Edit
                        </Link>
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                        <div className="flex items-center gap-3 p-3 bg-gray-50 rounded-lg">
                            <div className="bg-white p-2 rounded-full shadow-sm"><User size={18} className="text-green-800" /></div>
                            <div>
                                <p className="text-xs text-gray-500 uppercase tracking-wide font-semibold">Name</p>
                                <p className="text-gray-900 font-medium">{user.name}</p>
                            </div>
                        </div>
                        <div className="flex items-center gap-3 p-3 bg-gray-50 rounded-lg">
                            <div className="bg-white p-2 rounded-full shadow-sm"><Mail size={18} className="text-green-800" /></div>
                            <div>
                                <p className="text-xs text-gray-500 uppercase tracking-wide font-semibold">Email</p>
                                <p className="text-gray-900 font-medium">{user.email}</p>
                            </div>
                        </div>
                        <div className="flex items-center gap-3 p-3 bg-gray-50 rounded-lg">
                            <div className="bg-white p-2 rounded-full shadow-sm"><Phone size={18} className="text-green-800" /></div>
                            <div>
                                <p className="text-xs text-gray-500 uppercase tracking-wide font-semibold">Mobile</p>
                                <p className="text-gray-900 font-medium">{user.phone || 'N/A'}</p>
                            </div>
                        </div>
                        <div className="flex items-center gap-3 p-3 bg-gray-50 rounded-lg">
                            <div className="bg-white p-2 rounded-full shadow-sm"><MapPin size={18} className="text-green-800" /></div>
                            <div>
                                <p className="text-xs text-gray-500 uppercase tracking-wide font-semibold">Address</p>
                                <p className="text-gray-900 font-medium truncate" title={user.address}>{user.address || 'N/A'}</p>
                            </div>
                        </div>
                    </div>
                </div>

                {/* Listings Grid */}
                <h2 className="text-2xl font-serif font-bold text-green-900 mb-6 flex items-center gap-2">
                    <Home size={24} /> Your Listings
                </h2>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-12">
                    {user.listings && user.listings.length > 0 ? user.listings.map(listing => (
                        <div key={listing.id} className="bg-white rounded-2xl overflow-hidden shadow-sm border border-gray-100 flex flex-col md:flex-row">
                            <img src={stay1} alt={listing.title} className="w-full md:w-48 h-48 object-cover" />
                            <div className="p-6 flex flex-col justify-between flex-1">
                                <div>
                                    <div className="flex justify-between items-start mb-2">
                                        <h3 className="text-xl font-bold text-gray-900">{listing.title}</h3>
                                        <span className={`px-2 py-1 text-xs font-bold rounded-full ${listing.status === 'Live' ? 'bg-green-100 text-green-800' : 'bg-yellow-100 text-yellow-800'}`}>
                                            {listing.status}
                                        </span>
                                    </div>
                                    <div className="flex items-center gap-4 text-sm text-gray-500">
                                        <span className="flex items-center gap-1"><Star size={14} className="text-yellow-500" /> {listing.rating || 'N/A'} ({listing.reviews} reviews)</span>
                                    </div>
                                </div>
                                <div className="flex gap-3 mt-4">
                                    <button className="text-sm font-medium text-green-800 hover:underline">Edit</button>
                                    <button className="text-sm font-medium text-gray-500 hover:text-gray-900">Calendar</button>
                                </div>
                            </div>
                        </div>
                    )) : (
                        <p>No listings found.</p>
                    )}
                </div>

                {/* Reviews Section */}
                <h2 className="text-2xl font-serif font-bold text-green-900 mb-6 flex items-center gap-2">
                    <MessageSquare size={24} /> Recent Guest Reviews
                </h2>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    {user.reviews && user.reviews.length > 0 ? user.reviews.map(review => (
                        <div key={review.id} className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100">
                            <div className="flex justify-between items-start mb-4">
                                <div>
                                    <h4 className="font-bold text-gray-900">{review.author}</h4>
                                    <p className="text-xs text-gray-500">Stayed at {review.property}</p>
                                </div>
                                <span className="flex text-yellow-500 text-sm">{'★'.repeat(review.rating)}</span>
                            </div>
                            <p className="text-gray-600 italic">"{review.text}"</p>
                        </div>
                    )) : (
                        <p className="text-gray-500">No reviews yet.</p>
                    )}
                </div>
            </div>
        </div>
    );
};

export default HostDashboard;
