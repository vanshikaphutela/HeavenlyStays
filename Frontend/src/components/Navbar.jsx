import React, { useState, useEffect } from 'react';
import { Menu, X, User, Calendar, LogIn, LogOut, Search } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const Navbar = () => {
    const [isOpen, setIsOpen] = useState(false);
    const [scrolled, setScrolled] = useState(false);
    const { user, logout } = useAuth();
    const navigate = useNavigate();

    useEffect(() => {
        const handleScroll = () => {
            setScrolled(window.scrollY > 20);
        };
        window.addEventListener('scroll', handleScroll);
        return () => window.removeEventListener('scroll', handleScroll);
    }, []);

    return (
        <nav className={`fixed w-full z-50 transition-all duration-300 ${scrolled ? 'py-4 shadow-lg' : 'py-6'} bg-gradient-to-r from-green-950 via-green-900 to-green-950 text-white`}>
            <div className="container mx-auto px-6 flex justify-between items-center">
                <Link to="/" className="text-2xl font-serif font-bold text-white tracking-wide">
                    Heavenly Stays
                </Link>

                {/* Desktop Menu */}
                <div className="hidden md:flex items-center space-x-6">
                    {/* Search Bar */}
                    <div className="relative group">
                        <input
                            type="text"
                            placeholder="Where to?"
                            className="pl-10 pr-4 py-2 bg-white/10 border border-white/20 rounded-full text-white placeholder-white/60 focus:outline-none focus:bg-white/20 transition-all w-64"
                            onKeyDown={(e) => {
                                if (e.key === 'Enter') {
                                    navigate('/properties', { state: { searchQuery: e.target.value } });
                                }
                            }}
                        />
                        <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-white/60" size={18} />
                    </div>

                    <Link to={user?.role === 'host' ? '/host-dashboard' : '/properties'} className="text-white hover:text-green-200 font-medium transition-colors">
                        {user?.role === 'host' ? 'My Listings' : 'Explore Stays'}
                    </Link>

                    {user ? (
                        <>
                            <Link to={user.role === 'host' ? '/host-dashboard' : '/guest-dashboard'} className="flex items-center gap-2 font-medium hover:text-green-200 transition-colors text-white">
                                <User size={18} /> {user.name} ({user.role})
                            </Link>
                            <button onClick={logout} className="flex items-center gap-2 px-3 py-1.5 rounded-full font-medium transition-all transform hover:scale-105 bg-white/10 text-white hover:bg-white/20 border border-white/30 text-sm">
                                <LogOut size={16} />
                            </button>
                        </>
                    ) : (
                        <Link to="/login">
                            <button className="flex items-center gap-2 px-5 py-2 rounded-full font-medium transition-all transform hover:scale-105 bg-white text-green-900 hover:bg-green-50 shadow-md">
                                <LogIn size={18} /> Sign In
                            </button>
                        </Link>
                    )}
                </div>

                {/* Mobile Toggle */}
                <button className="md:hidden text-green-100 font-bold" onClick={() => setIsOpen(!isOpen)}>
                    {isOpen ? <X size={28} /> : <Menu size={28} />}
                </button>
            </div>

            {/* Mobile Menu */}
            {isOpen && (
                <div className="md:hidden absolute top-full left-0 w-full bg-white shadow-lg py-6 px-6 flex flex-col space-y-4">
                    {user ? (
                        <>
                            <Link to={user.role === 'host' ? '/host-dashboard' : '/properties'} onClick={() => setIsOpen(false)} className="text-green-800 font-medium p-2 hover:bg-green-50 rounded-lg">
                                {user.role === 'host' ? 'My Listings' : 'Explore Stays'}
                            </Link>
                            <Link to={user.role === 'host' ? '/host-dashboard' : '/guest-dashboard'} className="flex items-center gap-2 text-green-800 font-medium p-2 hover:bg-green-50 rounded-lg">
                                <User size={20} /> {user.name} ({user.role})
                            </Link>
                            {user.role === 'guest' && <Link to="/guest-dashboard" onClick={() => setIsOpen(false)} className="flex items-center gap-2 text-green-800 font-medium p-2 hover:bg-green-50 rounded-lg"><Calendar size={20} /> My Bookings</Link>}
                            <button onClick={logout} className="flex items-center gap-2 text-green-800 font-medium p-2 hover:bg-green-50 rounded-lg w-full text-left">
                                <LogOut size={20} /> Sign Out
                            </button>
                        </>
                    ) : (
                        <Link to="/login" onClick={() => setIsOpen(false)}>
                            <button className="flex items-center justify-center gap-2 w-full bg-green-800 text-white py-3 rounded-xl font-medium">
                                <LogIn size={20} /> Sign In
                            </button>
                        </Link>
                    )}
                </div>
            )}
        </nav>
    );
};

export default Navbar;
