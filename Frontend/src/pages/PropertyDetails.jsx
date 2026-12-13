import React, { useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, CalendarDays, Check, MapPin, Star, Users } from 'lucide-react';
import { apiRequest, useAuth } from '../context/AuthContext';
import stay1 from '../assets/stay1.png';

const PropertyDetails = () => {
    const { id } = useParams();
    const { user, token } = useAuth();
    const [property, setProperty] = useState(null);
    const [reviews, setReviews] = useState([]);
    const [reviewSummary, setReviewSummary] = useState({ average: 0, count: 0 });
    const [selectedImage, setSelectedImage] = useState(0);
    const [selectedAddOns, setSelectedAddOns] = useState([]);
    const [dates, setDates] = useState({ checkIn: '', checkOut: '', adults: 1, children: 0, infants: 0, guestMessage: '' });
    const [couponInput, setCouponInput] = useState('');
    const [appliedCoupon, setAppliedCoupon] = useState('');
    const [quote, setQuote] = useState(null);
    const [checking, setChecking] = useState(false);
    const [error, setError] = useState('');
    const [busy, setBusy] = useState(false);
    const [success, setSuccess] = useState(false);
    const [loadError, setLoadError] = useState('');

    useEffect(() => {
        let cancelled = false;
        setProperty(null); setLoadError(''); setReviews([]); setSelectedImage(0); setSelectedAddOns([]); setDates({ checkIn: '', checkOut: '', adults: 1, children: 0, infants: 0, guestMessage: '' }); setAppliedCoupon(''); setCouponInput(''); setQuote(null); setSuccess(false);
        Promise.all([
            apiRequest(`/api/properties/${id}`),
            apiRequest(`/api/properties/${id}/reviews`)
        ]).then(([detail, reviewData]) => {
            if (cancelled) return;
            setProperty(detail.property);
            setReviewSummary(detail.reviewSummary);
            setReviews(reviewData.reviews);
        }).catch((err) => { if (!cancelled) setLoadError(err.message); });
        return () => { cancelled = true; };
    }, [id]);

    const guestCount = Number(dates.adults) + Number(dates.children) + Number(dates.infants);
    const imageList = useMemo(() => property?.images?.length ? property.images : [{ url: stay1, publicId: 'placeholder' }], [property]);

    useEffect(() => {
        if (!property || !dates.checkIn || !dates.checkOut || dates.checkOut <= dates.checkIn) {
            setQuote(null); setChecking(false); return undefined;
        }
        let cancelled = false;
        setChecking(true); setQuote(null); setError('');
        const timer = setTimeout(() => {
            const params = new URLSearchParams({
                checkIn: dates.checkIn,
                checkOut: dates.checkOut,
                adults: dates.adults,
                children: dates.children,
                infants: dates.infants,
                addOns: selectedAddOns.join(','),
                ...(appliedCoupon ? { couponCode: appliedCoupon } : {})
            });
            apiRequest(`/api/properties/${property._id}/availability?${params}`, token ? { token } : {})
                .then((result) => { if (!cancelled) setQuote(result); })
                .catch((err) => { if (!cancelled) setError(err.message); })
                .finally(() => { if (!cancelled) setChecking(false); });
        }, 200);
        return () => { cancelled = true; clearTimeout(timer); };
    }, [property, dates.checkIn, dates.checkOut, dates.adults, dates.children, dates.infants, selectedAddOns, appliedCoupon, token]);

    const requestBooking = async (event) => {
        event.preventDefault(); setBusy(true); setError('');
        try {
            await apiRequest(`/api/properties/${property._id}/bookings`, {
                token,
                method: 'POST',
                body: JSON.stringify({ ...dates, addOns: selectedAddOns, couponCode: appliedCoupon || undefined })
            });
            setSuccess(true);
        } catch (err) { setError(err.message); }
        finally { setBusy(false); }
    };

    if (loadError) return <main className="min-h-screen pt-32 px-6 text-center"><p className="text-red-700">{loadError}</p><Link to="/properties" className="inline-block mt-4 text-green-800 underline">Back to stays</Link></main>;
    if (!property) return <main className="min-h-screen pt-32 text-center text-gray-500">Loading property…</main>;

    const localMinDate = new Date().toISOString().slice(0, 10);
    const checkoutMin = dates.checkIn ? new Date(new Date(`${dates.checkIn}T00:00:00Z`).getTime() + 86400000).toISOString().slice(0, 10) : localMinDate;

    return <main className="min-h-screen bg-[#FDFCF8] pt-28 pb-16">
        <div className="container mx-auto px-6 max-w-6xl">
            <Link to="/properties" className="inline-flex items-center gap-2 text-sm text-green-900 hover:underline mb-5"><ArrowLeft size={16} /> All stays</Link>
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 mb-6"><div><h1 className="text-3xl md:text-4xl font-serif font-bold text-green-950">{property.title}</h1><p className="mt-2 text-gray-600 flex items-center gap-1"><MapPin size={16} /> {property.city && property.state ? `${property.city}, ${property.state}` : property.location}</p></div><p className="text-sm text-gray-600 flex items-center gap-1"><Star size={16} className="fill-yellow-400 text-yellow-500" /> {reviewSummary.count ? `${reviewSummary.average.toFixed(1)} · ${reviewSummary.count} reviews` : 'New stay'}</p></div>

            <section className="grid grid-cols-1 md:grid-cols-[1.5fr_1fr] gap-3 rounded-2xl overflow-hidden mb-8" aria-label="Property photos">
                <img src={imageList[selectedImage]?.url} alt={`${property.title} photo ${selectedImage + 1}`} className="w-full h-80 md:h-[430px] object-cover bg-gray-100" />
                <div className="grid grid-cols-2 gap-3 max-h-[430px] overflow-y-auto">{imageList.map((image, index) => <button key={image.publicId || index} type="button" onClick={() => setSelectedImage(index)} className={`relative overflow-hidden rounded-xl ${selectedImage === index ? 'ring-4 ring-green-700' : ''}`}><img src={image.url} alt={`${property.title} photo ${index + 1}`} className="w-full h-40 md:h-[208px] object-cover" /></button>)}</div>
            </section>

            <div className="grid grid-cols-1 lg:grid-cols-[1fr_380px] gap-10 items-start">
                <div className="space-y-8">
                    <section className="border-b border-gray-200 pb-6"><h2 className="text-2xl font-serif font-bold text-green-950">About this stay</h2><p className="mt-3 text-gray-700 leading-7 whitespace-pre-line">{property.description}</p><p className="mt-4 flex items-center gap-2 text-gray-600"><Users size={18} /> Up to {property.capacity} guests · {property.type}</p>{property.host?.name && <p className="mt-2 text-sm text-gray-500">Hosted by {property.host.name}</p>}</section>
                    <section className="border-b border-gray-200 pb-6"><h2 className="text-2xl font-serif font-bold text-green-950">What this place offers</h2>{property.amenities?.length ? <div className="grid grid-cols-2 gap-3 mt-4">{property.amenities.map((amenity) => <p key={amenity} className="flex items-center gap-2 text-gray-700"><Check size={16} className="text-green-700" />{amenity}</p>)}</div> : <p className="mt-3 text-gray-500">The host has not added amenities yet.</p>}</section>
                    {property.addOns?.length > 0 && <section className="border-b border-gray-200 pb-6"><h2 className="text-2xl font-serif font-bold text-green-950">Optional extras</h2><div className="space-y-3 mt-4">{property.addOns.map((extra) => <label key={extra._id} className="flex items-start gap-3 rounded-xl border border-gray-200 bg-white p-4 cursor-pointer"><input type="checkbox" checked={selectedAddOns.includes(extra._id)} onChange={() => setSelectedAddOns((current) => current.includes(extra._id) ? current.filter((idValue) => idValue !== extra._id) : [...current, extra._id])} className="mt-1" /><span className="flex-1"><b>{extra.name}</b>{extra.description && <span className="block text-sm text-gray-600 mt-1">{extra.description}</span>}<span className="block text-sm text-green-900 mt-1">₹{extra.price} {extra.billingUnit === 'per_stay' ? 'per stay' : extra.billingUnit === 'per_night' ? 'per night' : 'per guest, per night'}</span></span></label>)}</div></section>}
                    <section><h2 className="text-2xl font-serif font-bold text-green-950">Guest reviews</h2><p className="mt-2 text-sm text-gray-600">{reviewSummary.count ? `${reviewSummary.average.toFixed(1)} out of 5 · ${reviewSummary.count} verified stay reviews` : 'No reviews yet. Be the first guest to share your experience.'}</p><div className="grid md:grid-cols-2 gap-4 mt-4">{reviews.map((review) => <article key={review._id} className="p-5 bg-white rounded-xl border border-gray-100"><div className="flex items-center justify-between"><b>{review.guest?.name || 'Guest'}</b><span className="text-amber-500">{'★'.repeat(review.rating)}{'☆'.repeat(5 - review.rating)}</span></div>{review.title && <h3 className="font-semibold mt-2">{review.title}</h3>}<p className="text-sm text-gray-600 mt-2">{review.comment}</p><p className="text-xs text-gray-400 mt-3">{new Date(review.createdAt).toLocaleDateString()}</p></article>)}</div></section>
                </div>

                <aside className="lg:sticky lg:top-28 bg-white rounded-2xl p-6 shadow-lg border border-gray-100">
                    <div className="flex items-baseline gap-2"><strong className="text-3xl text-green-950">₹{property.price}</strong><span className="text-gray-500">per night</span></div>
                    <form onSubmit={requestBooking} className="space-y-4 mt-5">
                        <div className="grid grid-cols-2 gap-2"><label className="text-xs font-semibold">CHECK-IN<input required type="date" min={localMinDate} value={dates.checkIn} onChange={(e) => setDates({ ...dates, checkIn: e.target.value, checkOut: '' })} className="block w-full mt-1 p-2 border rounded-lg text-sm" /></label><label className="text-xs font-semibold">CHECK-OUT<input required type="date" min={checkoutMin} value={dates.checkOut} onChange={(e) => setDates({ ...dates, checkOut: e.target.value })} className="block w-full mt-1 p-2 border rounded-lg text-sm" /></label></div>
                        <div className="grid grid-cols-3 gap-2">{[['adults', 'Adults', 1], ['children', 'Children', 0], ['infants', 'Infants', 0]].map(([key, label, min]) => <label key={key} className="text-xs font-semibold">{label}<input type="number" min={min} max={property.capacity} value={dates[key]} onChange={(e) => setDates({ ...dates, [key]: Number(e.target.value) })} className="block w-full mt-1 p-2 border rounded-lg text-sm" /></label>)}</div>
                        <p className="text-xs text-gray-500">{guestCount} guests · capacity {property.capacity}</p>
                        <div className="flex gap-2"><input value={couponInput} onChange={(e) => setCouponInput(e.target.value.toUpperCase())} placeholder="Coupon code" className="min-w-0 flex-1 p-2 border rounded-lg uppercase" /><button type="button" onClick={() => setAppliedCoupon(couponInput.trim())} className="px-3 py-2 border border-green-800 text-green-800 rounded-lg text-sm">Apply</button></div>
                        {checking && <p className="text-sm text-gray-500">Checking availability and price…</p>}
                        {quote && <div className={`p-4 rounded-xl text-sm ${quote.available ? 'bg-green-50' : 'bg-red-50'}`}><p className={`font-semibold ${quote.available ? 'text-green-900' : 'text-red-800'}`}>{quote.message}</p>{quote.available && <div className="space-y-2 mt-3 text-gray-700"><p className="flex justify-between"><span>₹{quote.pricing.nightlyRate} × {quote.pricing.nights} nights</span><span>₹{quote.pricing.subtotal}</span></p>{quote.pricing.cleaningFee > 0 && <p className="flex justify-between"><span>Cleaning fee</span><span>₹{quote.pricing.cleaningFee}</span></p>}{quote.selectedAddOns.map((item) => <p key={`${item.name}-${item.billingUnit}`} className="flex justify-between gap-2"><span>{item.name} × {item.quantity}</span><span>₹{item.total}</span></p>)}{quote.pricing.discount > 0 && <p className="flex justify-between text-green-800"><span>Coupon discount{quote.coupon?.code ? ` (${quote.coupon.code})` : ''}</span><span>−₹{quote.pricing.discount}</span></p>}<p className="border-t pt-2 flex justify-between font-bold text-gray-950"><span>Total</span><span>₹{quote.pricing.total}</span></p><p className="text-xs text-gray-500">Instant confirmation. Payment is arranged with the host offline.</p></div>}</div>}
                        {!user && <p className="text-sm text-amber-800">Sign in as a guest to book. <Link to="/login" className="underline font-semibold">Sign in</Link></p>}
                        {user?.role === 'host' && <p className="text-sm text-amber-800">Switch to a guest profile to book a stay.</p>}
                        {error && <p role="alert" className="text-sm text-red-700">{error}</p>}
                        {success ? <div className="p-4 bg-green-50 rounded-xl text-green-900"><p className="font-bold">Booking confirmed</p><p className="text-sm mt-1">Your stay is booked. Please arrange payment with the host offline.</p><Link to="/guest-dashboard" className="inline-block mt-3 underline font-semibold">Go to My Bookings</Link></div> : <button disabled={busy || checking || !quote?.available || user?.role !== 'guest'} className="w-full py-3 rounded-xl bg-green-800 text-white font-bold disabled:opacity-50">{busy ? 'Confirming…' : 'Book stay'}</button>}
                        <p className="text-center text-xs text-gray-500">No payment is collected on this website.</p>
                    </form>
                </aside>
            </div>
        </div>
    </main>;
};

export default PropertyDetails;
