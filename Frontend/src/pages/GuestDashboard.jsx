import React, { useEffect, useState } from 'react';
import { useAuth, apiRequest } from '../context/AuthContext';
import { Calendar, Award, Clock, User, MapPin, Phone, Mail } from 'lucide-react';
import { Link } from 'react-router-dom';
import stay1 from '../assets/stay1.png';

const GuestDashboard = () => {
    const { user, token } = useAuth();
    const [bookings, setBookings] = useState([]);
    const [bookingError, setBookingError] = useState('');
    const [coupons, setCoupons] = useState([]);
    const [rewardPoints, setRewardPoints] = useState(0);
    const [reviewDrafts, setReviewDrafts] = useState({});
    useEffect(() => {
        if (!token) return;
        Promise.all([
            apiRequest('/api/bookings/mine', { token }).then(({ bookings: items }) => setBookings(items)),
            apiRequest('/api/coupons/mine', { token }).then(({ coupons: items, rewardPoints: points }) => { setCoupons(items); setRewardPoints(points); })
        ]).catch((error) => setBookingError(error.message));
    }, [token]);
    const cancelBooking = async (bookingId) => {
        setBookingError('');
        try {
            const { booking } = await apiRequest(`/api/bookings/${bookingId}/cancel`, { token, method: 'PATCH' });
            setBookings((current) => current.map((item) => item._id === booking._id ? { ...item, status: booking.status } : item));
        } catch (error) { setBookingError(error.message); }
    };
    const submitReview = async (bookingId) => {
        const draft = reviewDrafts[bookingId] || { rating: 5, comment: '' };
        setBookingError('');
        try {
            await apiRequest(`/api/bookings/${bookingId}/review`, { token, method: 'POST', body: JSON.stringify(draft) });
            setBookings((current) => current.map((item) => item._id === bookingId ? { ...item, canReview: false, status: 'completed' } : item));
        } catch (error) { setBookingError(error.message); }
    };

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
                            <span className="text-4xl font-bold">{rewardPoints || user.rewardPoints || 0}</span>
                            <span className="text-sm opacity-80">pts</span>
                        </div>
                        <p className="text-xs text-green-100/80 mt-3">Earn 10 points per ₹100 paid. 1 point = ₹1 off through coupons.</p>
                    </div>
                </div>

                <section className="bg-white rounded-2xl p-6 border border-gray-100 shadow-sm mb-10"><div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2 mb-5"><div><h2 className="text-2xl font-serif font-bold text-green-950">Your coupons</h2><p className="text-sm text-gray-500 mt-1">Use a coupon when requesting a stay. Each code can be used once.</p></div><span className="text-sm font-semibold text-green-800">{coupons.filter((coupon) => !coupon.usedAt && !coupon.reservedBooking && new Date(coupon.expiresAt) > new Date()).length} available</span></div>{coupons.length ? <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">{coupons.map((coupon) => { const expired = new Date(coupon.expiresAt) <= new Date(); const state = coupon.usedAt ? 'Used' : coupon.reservedBooking ? 'In use' : expired ? 'Expired' : 'Available'; return <article key={coupon._id} className="border border-dashed border-green-300 bg-green-50/50 rounded-xl p-4"><div className="flex justify-between gap-3"><strong className="tracking-wider text-green-950">{coupon.code}</strong><span className="text-xs text-gray-500">{state}</span></div><p className="mt-2 font-semibold">{coupon.discountType === 'percent' ? `${coupon.discountValue}% off` : `₹${coupon.discountValue} off`}</p><p className="text-xs text-gray-600 mt-1">Minimum spend ₹{coupon.minimumSpend} · Expires {new Date(coupon.expiresAt).toLocaleDateString()}</p>{state === 'Available' && <button onClick={() => navigator.clipboard?.writeText(coupon.code)} className="text-xs text-green-800 font-bold mt-3 underline">Copy code</button>}</article>; })}</div> : <p className="text-gray-500">Your 10% welcome coupon appears here.</p>}</section>

                <h2 className="text-2xl font-serif font-bold text-green-900 mb-6 flex items-center gap-2">
                    <Calendar size={24} /> Upcoming Bookings
                </h2>

                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 mb-12">
                    {bookings.length > 0 ? bookings.map(booking => (
                        <div key={booking._id} className="bg-white rounded-2xl overflow-hidden shadow-sm border border-gray-100">
                            <img src={booking.property?.images?.[0]?.url || stay1} alt={booking.property?.title} className="w-full h-48 object-cover" />
                            <div className="p-6">
                                <span className={`inline-block px-3 py-1 text-xs font-bold rounded-full mb-3 ${booking.status === 'confirmed' ? 'bg-green-100 text-green-800' : booking.status === 'requested' ? 'bg-amber-100 text-amber-800' : 'bg-gray-100 text-gray-600'}`}>{booking.status}</span>
                                <h3 className="text-xl font-bold text-gray-900 mb-2">{booking.property?.title || 'Property unavailable'}</h3>
                                <p className="text-gray-500 text-sm flex items-center gap-1">
                                    <Clock size={14} /> {new Date(booking.checkIn).toLocaleDateString()} – {new Date(booking.checkOut).toLocaleDateString()}
                                </p>
                                <p className="text-sm text-gray-600 mt-2">{booking.adults || booking.guests} adults{booking.children ? `, ${booking.children} children` : ''}{booking.infants ? `, ${booking.infants} infants` : ''} · Host {booking.host?.name || booking.host?.email} · Payment {booking.paymentStatus || 'unpaid'}</p>
                                <div className="mt-4 border-t pt-3 text-sm text-gray-600 space-y-1"><p className="flex justify-between"><span>₹{booking.pricing?.nightlyRate ?? booking.property?.price} × {booking.pricing?.nights ?? Math.round((new Date(booking.checkOut) - new Date(booking.checkIn)) / 86400000)} nights</span><span>₹{booking.pricing?.subtotal ?? booking.totalPrice}</span></p>{booking.pricing?.cleaningFee > 0 && <p className="flex justify-between"><span>Cleaning fee</span><span>₹{booking.pricing.cleaningFee}</span></p>}{booking.selectedAddOns?.map((item) => <p key={`${item.name}-${item.billingUnit}`} className="flex justify-between gap-2"><span>{item.name} × {item.quantity}</span><span>₹{item.total}</span></p>)}{booking.pricing?.discount > 0 && <p className="flex justify-between text-green-800"><span>Coupon discount{booking.coupon?.code ? ` (${booking.coupon.code})` : ''}</span><span>−₹{booking.pricing.discount}</span></p>}<p className="flex justify-between font-bold text-gray-900"><span>Total</span><span>₹{booking.pricing?.total ?? booking.totalPrice}</span></p>{booking.paymentStatus === 'paid' && booking.rewardPointsAwarded > 0 && <p className="text-green-800">+{booking.rewardPointsAwarded} reward points earned</p>}</div>
                                {booking.status === 'requested' && booking.requestExpiresAt && <p className="text-xs text-amber-800 mt-2">Host response due {new Date(booking.requestExpiresAt).toLocaleString()}</p>}
                                {['requested', 'confirmed'].includes(booking.status) && booking.paymentStatus !== 'paid' && new Date(booking.checkIn) >= new Date(new Date().toDateString()) && <button onClick={() => cancelBooking(booking._id)} className="mt-4 text-sm font-semibold text-red-700 hover:underline">Cancel booking</button>}
                                {booking.canReview && <div className="mt-4 border-t pt-4"><h4 className="font-semibold">Review your stay</h4><select value={reviewDrafts[booking._id]?.rating || 5} onChange={(e) => setReviewDrafts((current) => ({ ...current, [booking._id]: { ...current[booking._id], rating: Number(e.target.value) } }))} className="mt-2 p-2 border rounded-lg"><option value={5}>5 stars</option><option value={4}>4 stars</option><option value={3}>3 stars</option><option value={2}>2 stars</option><option value={1}>1 star</option></select><textarea value={reviewDrafts[booking._id]?.comment || ''} onChange={(e) => setReviewDrafts((current) => ({ ...current, [booking._id]: { ...current[booking._id], comment: e.target.value } }))} placeholder="How was your stay?" rows="3" className="block w-full mt-2 p-2 border rounded-lg" /><button onClick={() => submitReview(booking._id)} disabled={!reviewDrafts[booking._id]?.comment?.trim()} className="mt-2 px-4 py-2 bg-green-800 text-white text-sm rounded-lg disabled:opacity-50">Submit review</button></div>}
                            </div>
                        </div>
                    )) : (
                        <p className="text-gray-500">{bookingError || 'No stays booked yet. Explore properties to plan your next trip.'}</p>
                    )}
                </div>
                {bookingError && <p role="alert" className="mb-5 text-sm text-red-700">{bookingError}</p>}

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
