import React, { useState, useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { Search, MapPin, Filter, Star, Users, Home as HomeIcon, Wifi, Coffee, Wind } from 'lucide-react';
import stay1 from '../assets/stay1.png';
import { apiRequest, useAuth } from '../context/AuthContext';

const Properties = () => {
    const locationState = useLocation();
    const [searchTerm, setSearchTerm] = useState('');
    const [filteredProperties, setFilteredProperties] = useState([]);
    const [sortBy, setSortBy] = useState('recommended');
    const [selectedAmenities, setSelectedAmenities] = useState([]);
    const [minRating, setMinRating] = useState(0);
    const [properties, setProperties] = useState([]);
    const [loadingProperties, setLoadingProperties] = useState(true);
    const [bookingProperty, setBookingProperty] = useState(null);
    const [dates, setDates] = useState({ checkIn: '', checkOut: '', guests: 1 });
    const [message, setMessage] = useState('');
    const [busy, setBusy] = useState(false);
    const { user, token } = useAuth();

    useEffect(() => {
        setLoadingProperties(true);
        const endpoint = user?.role === 'host' ? '/api/properties/mine' : '/api/properties';
        apiRequest(endpoint, user?.role === 'host' ? { token } : {})
            .then(({ properties: items }) => setProperties(items))
            .catch((error) => setMessage(`Could not load properties: ${error.message}`))
            .finally(() => setLoadingProperties(false));
    }, [user?.role, token]);

    // Initial search from navigation state (navbar search)
    useEffect(() => {
        if (locationState.state?.searchQuery) {
            setSearchTerm(locationState.state.searchQuery);
        }
    }, [locationState.state]);

    // Filtering Logic
    useEffect(() => {
        let result = properties;

        // Filter by Location/Search Term
        if (searchTerm) {
            result = result.filter(property =>
                property.location.toLowerCase().includes(searchTerm.toLowerCase()) ||
                property.title.toLowerCase().includes(searchTerm.toLowerCase())
            );
        }

        // Filter by Amenities
        if (selectedAmenities.length > 0) {
            result = result.filter(property =>
                selectedAmenities.every(amenity => property.amenities.includes(amenity))
            );
        }

        // Filter by Rating
        if (minRating > 0) {
            result = result.filter(property => property.rating >= minRating);
        }

        // Sorting Logic
        if (sortBy === 'priceLow') {
            result.sort((a, b) => a.price - b.price);
        } else if (sortBy === 'priceHigh') {
            result.sort((a, b) => b.price - a.price);
        } else if (sortBy === 'rating') {
            result.sort((a, b) => b.rating - a.rating);
        }

        setFilteredProperties(result);
    }, [properties, searchTerm, sortBy, selectedAmenities, minRating]);

    const bookStay = async (event) => {
        event.preventDefault(); setBusy(true); setMessage('');
        try {
            await apiRequest(`/api/properties/${bookingProperty._id}/bookings`, { token, method: 'POST', body: JSON.stringify(dates) });
            setMessage('Your stay is booked. View it in your guest dashboard.'); setBookingProperty(null);
        } catch (error) { setMessage(error.message); }
        finally { setBusy(false); }
    };

    const toggleAmenity = (amenity) => {
        setSelectedAmenities(prev =>
            prev.includes(amenity) ? prev.filter(a => a !== amenity) : [...prev, amenity]
        );
    };

    return (
        <div className="pt-24 pb-12 bg-[#FDFCF8] min-h-screen">
            <div className="container mx-auto px-6">
                <div className="flex flex-col md:flex-row justify-between items-end mb-8 gap-4">
                    <div>
                        <h1 className="text-4xl font-serif font-bold text-green-950 mb-2">{user?.role === 'host' ? 'My Listings' : 'Explore Stays'}</h1>
                        <p className="text-gray-600">{user?.role === 'host' ? 'Manage and review the properties you have listed.' : 'Find the perfect place for your next getaway.'}</p>
                    </div>

                    {/* Search Bar on Page */}
                    <div className="relative w-full md:w-96">
                        <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" size={20} />
                        <input
                            type="text"
                            placeholder="Search by location..."
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                            className="w-full pl-12 pr-4 py-3 bg-white border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-green-800 shadow-sm"
                        />
                    </div>
                </div>

                <div className="flex flex-col lg:flex-row gap-8">
                    {/* Sidebar Filters */}
                    <div className="w-full lg:w-1/4 space-y-8">
                        {/* Sort */}
                        <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100">
                            <h3 className="font-bold text-gray-900 mb-4 flex items-center gap-2"><Filter size={18} /> Sort By</h3>
                            <select
                                value={sortBy}
                                onChange={(e) => setSortBy(e.target.value)}
                                className="w-full p-2 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-green-800 bg-gray-50"
                            >
                                <option value="recommended">Recommended</option>
                                <option value="priceLow">Price: Low to High</option>
                                <option value="priceHigh">Price: High to Low</option>
                                <option value="rating">Top Rated</option>
                            </select>
                        </div>

                        {/* Amenities Filter */}
                        <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100">
                            <h3 className="font-bold text-gray-900 mb-4">Amenities</h3>
                            <div className="space-y-3">
                                {["Pool", "WiFi", "AC", "Kitchen", "Fireplace", "Gym", "Parking"].map(amenity => (
                                    <label key={amenity} className="flex items-center gap-3 cursor-pointer group">
                                        <input
                                            type="checkbox"
                                            checked={selectedAmenities.includes(amenity)}
                                            onChange={() => toggleAmenity(amenity)}
                                            className="w-4 h-4 text-green-800 border-gray-300 rounded focus:ring-green-800"
                                        />
                                        <span className="text-gray-600 group-hover:text-green-800 transition-colors">{amenity}</span>
                                    </label>
                                ))}
                            </div>
                        </div>

                        {/* Rating Filter */}
                        <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100">
                            <h3 className="font-bold text-gray-900 mb-4">Min Rating</h3>
                            <div className="flex flex-col gap-2">
                                {[4.5, 4.0, 3.5].map(rate => (
                                    <button
                                        key={rate}
                                        onClick={() => setMinRating(minRating === rate ? 0 : rate)}
                                        className={`flex items-center gap-2 px-3 py-2 rounded-lg text-sm font-medium transition-colors ${minRating === rate ? 'bg-green-100 text-green-800' : 'hover:bg-gray-50 text-gray-600'}`}
                                    >
                                        <div className="flex text-yellow-500">
                                            {'★'.repeat(Math.floor(rate))}
                                            {rate % 1 !== 0 && '½'}
                                        </div>
                                        <span>& up</span>
                                    </button>
                                ))}
                            </div>
                        </div>
                    </div>

                    {/* Property Grid */}
                    <div className="w-full lg:w-3/4">
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                            {loadingProperties ? (
                                <p className="col-span-full py-12 text-center text-gray-500">Loading stays…</p>
                            ) : filteredProperties.length > 0 ? filteredProperties.map(property => (
                                <div key={property._id} className="bg-white rounded-2xl overflow-hidden shadow-sm border border-gray-100 group hover:shadow-lg transition-all duration-300">
                                    <div className="relative h-64 overflow-hidden">
                                        <img src={property.images?.[0]?.url || stay1} alt={property.title} className="w-full h-full object-cover transform group-hover:scale-105 transition-transform duration-500" />
                                        <div className="absolute top-4 right-4 bg-white/90 backdrop-blur-sm px-3 py-1 rounded-full text-xs font-bold text-green-900 flex items-center gap-1 shadow-sm">
                                            <Star size={12} className="text-yellow-500 fill-yellow-500" /> New
                                        </div>
                                    </div>
                                    <div className="p-6">
                                        <div className="flex justify-between items-start mb-2">
                                            <div>
                                                <h3 className="text-xl font-bold text-gray-900 group-hover:text-green-800 transition-colors">{property.title}</h3>
                                                <p className="text-sm text-gray-500 flex items-center gap-1 mt-1">
                                                    <MapPin size={14} /> {property.location}
                                                </p>
                                            </div>
                                        </div>

                                        <div className="flex items-center gap-4 my-4 text-xs text-gray-500">
                                            <span className="flex items-center gap-1"><Users size={14} /> {property.capacity} Guests</span>
                                            <span className="flex items-center gap-1"><HomeIcon size={14} /> {property.type}</span>
                                        </div>

                                        <div className="flex flex-wrap gap-2 mb-6">
                                            {property.amenities.slice(0, 3).map((am, i) => (
                                                <span key={i} className="px-2 py-1 bg-gray-50 text-gray-600 text-xs rounded-md border border-gray-100">{am}</span>
                                            ))}
                                            {property.amenities.length > 3 && <span className="px-2 py-1 bg-gray-50 text-gray-600 text-xs rounded-md border border-gray-100">+{property.amenities.length - 3} more</span>}
                                        </div>

                                        <div className="flex items-center justify-between mt-auto pt-4 border-t border-gray-50">
                                            <div>
                                                <span className="text-2xl font-bold text-green-950">₹{property.price}</span>
                                                <span className="text-sm text-gray-500"> / night</span>
                                            </div>
                                            {user?.role !== 'host' && <button onClick={() => { setBookingProperty(property); setMessage(''); }} className="px-4 py-2 bg-green-800 text-white text-sm font-medium rounded-lg hover:bg-green-900 transition-colors">Book stay</button>}
                                        </div>
                                    </div>
                                </div>
                            )) : (
                                <div className="col-span-full py-12 text-center text-gray-500">
                                    <p className="text-lg">{user?.role === 'host' ? 'You have no listings yet.' : 'No properties found matching your criteria.'}</p>
                                    <button onClick={() => { setSearchTerm(''); setSelectedAmenities([]); setMinRating(0); }} className="text-green-800 font-medium hover:underline mt-2">Clear all filters</button>
                                </div>
                            )}
                        </div>
                    </div>
                </div>
                {message && <p role="status" className="mt-4 text-sm text-green-900">{message}</p>}
            </div>
            {bookingProperty && <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4"><form onSubmit={bookStay} className="bg-white rounded-2xl p-6 w-full max-w-md space-y-4"><h2 className="text-xl font-bold">Book {bookingProperty.title}</h2>{!user && <p className="text-sm text-gray-600">Sign in as a guest to complete your booking.</p>}<label className="block text-sm">Check in<input required type="date" min={new Date().toISOString().slice(0, 10)} value={dates.checkIn} onChange={(e) => setDates({ ...dates, checkIn: e.target.value })} className="block w-full mt-1 p-2 border rounded-lg" /></label><label className="block text-sm">Check out<input required type="date" min={dates.checkIn || new Date().toISOString().slice(0, 10)} value={dates.checkOut} onChange={(e) => setDates({ ...dates, checkOut: e.target.value })} className="block w-full mt-1 p-2 border rounded-lg" /></label><label className="block text-sm">Guests<input required type="number" min="1" max={bookingProperty.capacity} value={dates.guests} onChange={(e) => setDates({ ...dates, guests: Number(e.target.value) })} className="block w-full mt-1 p-2 border rounded-lg" /></label>{message && <p className="text-sm text-red-700">{message}</p>}<div className="flex gap-3"><button type="button" onClick={() => setBookingProperty(null)} className="flex-1 p-3 border rounded-lg">Close</button><button disabled={busy || !user} className="flex-1 p-3 bg-green-800 text-white rounded-lg disabled:opacity-50">{busy ? 'Booking…' : 'Confirm booking'}</button></div></form></div>}
        </div>
    );
};

export default Properties;
