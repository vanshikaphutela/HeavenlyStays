import React, { useState, useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { Search, MapPin, Filter, Star, Users, Home as HomeIcon, Wifi, Coffee, Wind } from 'lucide-react';
import stay1 from '../assets/stay1.png';

// Mock Data for Properties
const MOCK_PROPERTIES = [
    {
        id: 1,
        title: "Sunset Villa",
        location: "Malibu, CA",
        rating: 4.9,
        reviews: 120,
        price: 450,
        capacity: 8,
        amenities: ["Pool", "WiFi", "AC", "Kitchen"],
        image: stay1,
        type: "Villa"
    },
    {
        id: 2,
        title: "Cozy Mountain Cabin",
        location: "Aspen, CO",
        rating: 4.7,
        reviews: 85,
        price: 250,
        capacity: 4,
        amenities: ["WiFi", "Fireplace", "Kitchen"],
        image: stay1,
        type: "Cabin"
    },
    {
        id: 3,
        title: "Modern City Apartment",
        location: "New York, NY",
        rating: 4.5,
        reviews: 200,
        price: 300,
        capacity: 2,
        amenities: ["WiFi", "AC", "Gym"],
        image: stay1,
        type: "Apartment"
    },
    {
        id: 4,
        title: "Beachfront Bungalow",
        location: "Maui, HI",
        rating: 4.8,
        reviews: 150,
        price: 550,
        capacity: 6,
        amenities: ["Pool", "WiFi", "AC", "Beach Access"],
        image: stay1,
        type: "Bungalow"
    },
    {
        id: 5,
        title: "Lakeside Retreat",
        location: "Lake Tahoe, NV",
        rating: 4.6,
        reviews: 95,
        price: 320,
        capacity: 5,
        amenities: ["WiFi", "Kitchen", "Parking"],
        image: stay1,
        type: "Cabin"
    },
    {
        id: 6,
        title: "Downtown Loft",
        location: "Chicago, IL",
        rating: 4.4,
        reviews: 110,
        price: 200,
        capacity: 2,
        amenities: ["WiFi", "AC"],
        image: stay1,
        type: "Apartment"
    }
];

const Properties = () => {
    const locationState = useLocation();
    const [searchTerm, setSearchTerm] = useState('');
    const [filteredProperties, setFilteredProperties] = useState(MOCK_PROPERTIES);
    const [sortBy, setSortBy] = useState('recommended');
    const [selectedAmenities, setSelectedAmenities] = useState([]);
    const [minRating, setMinRating] = useState(0);

    // Initial search from navigation state (navbar search)
    useEffect(() => {
        if (locationState.state?.searchQuery) {
            setSearchTerm(locationState.state.searchQuery);
        }
    }, [locationState.state]);

    // Filtering Logic
    useEffect(() => {
        let result = MOCK_PROPERTIES;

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
    }, [searchTerm, sortBy, selectedAmenities, minRating]);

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
                        <h1 className="text-4xl font-serif font-bold text-green-950 mb-2">Explore Stays</h1>
                        <p className="text-gray-600">Find the perfect place for your next getaway.</p>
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
                            {filteredProperties.length > 0 ? filteredProperties.map(property => (
                                <div key={property.id} className="bg-white rounded-2xl overflow-hidden shadow-sm border border-gray-100 group hover:shadow-lg transition-all duration-300">
                                    <div className="relative h-64 overflow-hidden">
                                        <img src={property.image} alt={property.title} className="w-full h-full object-cover transform group-hover:scale-105 transition-transform duration-500" />
                                        <div className="absolute top-4 right-4 bg-white/90 backdrop-blur-sm px-3 py-1 rounded-full text-xs font-bold text-green-900 flex items-center gap-1 shadow-sm">
                                            <Star size={12} className="text-yellow-500 fill-yellow-500" /> {property.rating}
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
                                                <span className="text-2xl font-bold text-green-950">${property.price}</span>
                                                <span className="text-sm text-gray-500"> / night</span>
                                            </div>
                                            <button className="px-4 py-2 bg-green-800 text-white text-sm font-medium rounded-lg hover:bg-green-900 transition-colors">
                                                View Details
                                            </button>
                                        </div>
                                    </div>
                                </div>
                            )) : (
                                <div className="col-span-full py-12 text-center text-gray-500">
                                    <p className="text-lg">No properties found matching your criteria.</p>
                                    <button onClick={() => { setSearchTerm(''); setSelectedAmenities([]); minRating(0); }} className="text-green-800 font-medium hover:underline mt-2">Clear all filters</button>
                                </div>
                            )}
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default Properties;
