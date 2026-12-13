import React, { useEffect, useState } from 'react';
import { useAuth, apiRequest } from '../context/AuthContext';
import { Home, Plus, User, Mail, Phone, MapPin, CalendarDays } from 'lucide-react';
import { Link } from 'react-router-dom';
import stay1 from '../assets/stay1.png';
import { INDIA_LOCATIONS } from '../data/indiaLocations';

const AMENITIES = ['WiFi', 'Kitchen', 'Air conditioning', 'Heating', 'Pool', 'Parking', 'Washer', 'Workspace', 'TV', 'Balcony', 'Garden', 'Pet friendly', 'Breakfast', 'Power backup'];
const emptyForm = { title: '', description: '', state: '', city: '', type: 'Villa', price: '', capacity: 1, amenities: [] };

const HostDashboard = () => {
    const { user, token } = useAuth();
    const [listings, setListings] = useState([]);
    const [bookings, setBookings] = useState([]);
    const [showForm, setShowForm] = useState(false);
    const [editingId, setEditingId] = useState(null);
    const [photos, setPhotos] = useState([]);
    const [form, setForm] = useState(emptyForm);
    const [customCity, setCustomCity] = useState('');
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState('');

    useEffect(() => {
        if (!token) return;
        Promise.all([
            apiRequest('/api/properties/mine', { token }).then(({ properties }) => setListings(properties)),
            apiRequest('/api/bookings/host', { token }).then(({ bookings: items }) => setBookings(items))
        ]).catch((err) => setError(err.message));
    }, [token]);

    const saveListing = async (event) => {
        event.preventDefault(); setBusy(true); setError('');
        try {
            const payload = { ...form, city: form.city === '__other__' ? customCity.trim() : form.city, price: Number(form.price), capacity: Number(form.capacity) };
            const path = editingId ? `/api/properties/${editingId}` : '/api/properties';
            const { property } = await apiRequest(path, { token, method: editingId ? 'PATCH' : 'POST', body: JSON.stringify(payload) });
            setListings((current) => editingId ? current.map((item) => item._id === property._id ? property : item) : [property, ...current]);
            setEditingId(property._id);
            if (photos.length) {
                const body = new FormData();
                photos.forEach((photo) => body.append('photos', photo));
                const result = await apiRequest(`/api/properties/${property._id}/images`, { token, method: 'POST', body });
                setListings((current) => current.map((item) => item._id === result.property._id ? result.property : item));
            }
            setEditingId(null); setForm(emptyForm); setPhotos([]); setShowForm(false);
        } catch (err) { setError(err.message); }
        finally { setBusy(false); }
    };

    const openCreateForm = () => { setEditingId(null); setForm(emptyForm); setCustomCity(''); setPhotos([]); setError(''); setShowForm(true); };
    const openEditForm = (listing) => {
        setEditingId(listing._id);
        const state = listing.state || '';
        const cityIsListed = (INDIA_LOCATIONS[state] || []).includes(listing.city);
        setForm({ title: listing.title, description: listing.description, state, city: cityIsListed ? listing.city : listing.city ? '__other__' : '', type: listing.type || 'Villa', price: listing.price, capacity: listing.capacity, amenities: listing.amenities || [] });
        setCustomCity(cityIsListed ? '' : listing.city || '');
        setPhotos([]); setError(''); setShowForm(true);
    };
    const removePhoto = async (listing, image) => {
        try {
            const { property } = await apiRequest(`/api/properties/${listing._id}/images`, { token, method: 'DELETE', body: JSON.stringify({ publicId: image.publicId }) });
            setListings((current) => current.map((item) => item._id === property._id ? property : item));
        } catch (err) { setError(err.message); }
    };
    const toggleAmenity = (amenity) => setForm((current) => ({ ...current, amenities: current.amenities.includes(amenity) ? current.amenities.filter((item) => item !== amenity) : [...current.amenities, amenity] }));

    if (!user) return <p>Loading...</p>;

    return (
        <div className="pt-24 pb-12 bg-[#FDFCF8] min-h-screen">
            <div className="container mx-auto px-6">
                <div className="flex flex-col md:flex-row justify-between items-start md:items-end mb-10 gap-4">
                    <div><h1 className="text-4xl font-serif font-bold text-green-950 mb-2">My Listings</h1><p className="text-gray-600">Manage your properties and guest bookings.</p></div>
                    <button onClick={openCreateForm} className="flex items-center gap-2 px-6 py-3 bg-green-800 text-white rounded-xl font-medium hover:bg-green-900 shadow-lg"><Plus size={20} /> List New Property</button>
                </div>

                <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100 mb-10">
                    <div className="flex justify-between items-center mb-4"><h2 className="text-xl font-serif font-bold text-green-900 flex items-center gap-2"><User size={20} /> Host Profile</h2><Link to="/complete-profile" className="text-xs text-green-800 font-bold hover:underline">Edit</Link></div>
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                        <p><User size={16} className="inline mr-2 text-green-800" />{user.name || 'Name not set'}</p><p><Mail size={16} className="inline mr-2 text-green-800" />{user.email}</p><p><Phone size={16} className="inline mr-2 text-green-800" />{user.phone || 'Phone not set'}</p><p><MapPin size={16} className="inline mr-2 text-green-800" />{user.address || 'Address not set'}</p>
                    </div>
                </div>

                {error && <p role="alert" className="mb-5 text-sm text-red-700">{error}</p>}
                <h2 className="text-2xl font-serif font-bold text-green-900 mb-6 flex items-center gap-2"><Home size={24} /> Your Listings</h2>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-12">
                    {listings.length ? listings.map((listing) => <article key={listing._id} className="bg-white rounded-2xl overflow-hidden shadow-sm border border-gray-100 flex flex-col sm:flex-row">
                        <img src={listing.images?.[0]?.url || stay1} alt={listing.title} className="w-full sm:w-48 h-48 object-cover" />
                        <div className="p-5 flex-1"><div className="flex justify-between gap-3"><h3 className="text-xl font-bold">{listing.title}</h3><span className={`h-fit px-2 py-1 text-xs rounded-full ${listing.active ? 'bg-green-100 text-green-800' : 'bg-gray-100 text-gray-600'}`}>{listing.active ? 'Live' : 'Unpublished'}</span></div><p className="text-sm text-gray-500 mt-2">{listing.city && listing.state ? `${listing.city}, ${listing.state}` : listing.location}</p><p className="mt-3">₹{listing.price} / night · Up to {listing.capacity} guests</p><p className="text-sm text-gray-500 mt-2">{listing.amenities?.join(' · ')}</p><button onClick={() => openEditForm(listing)} className="mt-4 text-sm font-semibold text-green-800 hover:underline">Edit listing</button></div>
                    </article>) : <p className="text-gray-500">You have no listings yet. Use “List New Property” to add one.</p>}
                </div>

                <h2 className="text-2xl font-serif font-bold text-green-900 mb-6 flex items-center gap-2"><CalendarDays size={24} /> Guest Bookings</h2>
                <div className="space-y-3">
                    {bookings.length ? bookings.map((booking) => <article key={booking._id} className="bg-white rounded-xl p-5 border border-gray-100 flex flex-col md:flex-row md:items-center justify-between gap-3"><div><h3 className="font-bold">{booking.property?.title || 'Property'} · {booking.guest?.name || booking.guest?.email}</h3><p className="text-sm text-gray-500">{new Date(booking.checkIn).toLocaleDateString()} – {new Date(booking.checkOut).toLocaleDateString()} · {booking.guests} guests</p></div><span className="text-sm font-semibold capitalize">{booking.status} · ₹{booking.totalPrice}</span></article>) : <p className="text-gray-500">No guest bookings yet.</p>}
                </div>
            </div>

            {showForm && <div className="fixed inset-0 z-[60] bg-black/50 flex items-center justify-center p-4 overflow-y-auto"><form onSubmit={saveListing} className="bg-white rounded-2xl p-6 w-full max-w-2xl space-y-4 my-8 max-h-[90vh] overflow-y-auto"><h2 className="text-2xl font-serif font-bold text-green-950">{editingId ? 'Edit property' : 'List a property'}</h2>
                <label className="block text-sm">Property name<input required value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} className="w-full mt-1 p-3 border rounded-lg" /></label>
                <label className="block text-sm">Property type<select value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value })} className="w-full mt-1 p-3 border rounded-lg">{['Villa', 'Apartment', 'Homestay', 'Hotel', 'Cottage', 'Farm stay', 'Other'].map((type) => <option key={type}>{type}</option>)}</select></label>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3"><label className="block text-sm">State / Union Territory<select required value={form.state} onChange={(e) => { setForm({ ...form, state: e.target.value, city: '' }); setCustomCity(''); }} className="w-full mt-1 p-3 border rounded-lg"><option value="">Select a state</option>{Object.keys(INDIA_LOCATIONS).map((state) => <option key={state}>{state}</option>)}</select></label><label className="block text-sm">City<select required value={form.city} disabled={!form.state} onChange={(e) => setForm({ ...form, city: e.target.value })} className="w-full mt-1 p-3 border rounded-lg disabled:bg-gray-100"><option value="">{form.state ? 'Select a city' : 'Select a state first'}</option>{(INDIA_LOCATIONS[form.state] || []).map((city) => <option key={city}>{city}</option>)}<option value="__other__">Other city…</option></select></label></div>
                {form.city === '__other__' && <label className="block text-sm">Enter city<input required value={customCity} onChange={(e) => setCustomCity(e.target.value)} className="w-full mt-1 p-3 border rounded-lg" /></label>}
                <label className="block text-sm">About this property<textarea required rows="4" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} placeholder="Describe rooms, views, nearby attractions, house rules, and what makes the stay special." className="w-full mt-1 p-3 border rounded-lg" /></label>
                <div className="grid grid-cols-2 gap-3"><label className="block text-sm">Price per night (₹)<input required type="number" min="0" step="1" value={form.price} onChange={(e) => setForm({ ...form, price: e.target.value })} className="w-full mt-1 p-3 border rounded-lg" /></label><label className="block text-sm">Guest capacity<input required type="number" min="1" step="1" value={form.capacity} onChange={(e) => setForm({ ...form, capacity: Number(e.target.value) })} className="w-full mt-1 p-3 border rounded-lg" /></label></div>
                <fieldset><legend className="text-sm font-semibold mb-2">Available amenities</legend><div className="grid grid-cols-2 sm:grid-cols-3 gap-2">{AMENITIES.map((amenity) => <label key={amenity} className="flex items-center gap-2 text-sm p-2 bg-gray-50 rounded-lg"><input type="checkbox" checked={form.amenities.includes(amenity)} onChange={() => toggleAmenity(amenity)} />{amenity}</label>)}</div></fieldset>
                {editingId && listings.find((item) => item._id === editingId)?.images?.length > 0 && <div><p className="text-sm font-semibold mb-2">Current photos</p><div className="flex flex-wrap gap-3">{listings.find((item) => item._id === editingId).images.map((image) => <div key={image.publicId} className="relative"><img src={image.url} alt="Property" className="w-24 h-20 object-cover rounded-lg" /><button type="button" onClick={() => removePhoto(listings.find((item) => item._id === editingId), image)} className="absolute -top-2 -right-2 bg-red-600 text-white rounded-full w-6 h-6" aria-label="Remove photo">×</button></div>)}</div></div>}
                <label className="block text-sm">Property photos (up to 10 total)<input type="file" accept="image/*" multiple onChange={(e) => setPhotos(Array.from(e.target.files || []).slice(0, Math.max(0, 10 - (listings.find((item) => item._id === editingId)?.images?.length || 0))))} className="block w-full mt-2 text-sm" /><span className="text-xs text-gray-500">Each image must be 5 MB or smaller. {photos.length} selected.</span></label>
                {error && <p role="alert" className="text-sm text-red-700">{error}</p>}
                <div className="flex gap-3"><button type="button" onClick={() => setShowForm(false)} className="flex-1 p-3 border rounded-lg">Cancel</button><button disabled={busy} className="flex-1 p-3 bg-green-800 text-white rounded-lg disabled:opacity-60">{busy ? 'Saving…' : editingId ? 'Save changes' : 'Publish listing'}</button></div>
            </form></div>}
        </div>
    );
};

export default HostDashboard;
