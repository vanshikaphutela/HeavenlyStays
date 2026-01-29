import React from 'react';
import { Facebook, Instagram, Twitter, Mail } from 'lucide-react';

const Footer = () => {
    return (
        <footer className="bg-green-950 text-green-100/80 py-16">
            <div className="container mx-auto px-6 grid grid-cols-1 md:grid-cols-4 gap-12">

                {/* Brand */}
                <div className="space-y-6">
                    <h2 className="text-2xl font-serif text-white">Heavenly Stays</h2>
                    <p className="text-sm leading-relaxed max-w-xs">
                        Curating the world's most breathtaking stays for your perfect getaway.
                        Luxury, nature, and serenity combined.
                    </p>
                    <div className="flex gap-4">
                        <a href="#" className="hover:text-white transition-colors"><Instagram size={20} /></a>
                        <a href="#" className="hover:text-white transition-colors"><Facebook size={20} /></a>
                        <a href="#" className="hover:text-white transition-colors"><Twitter size={20} /></a>
                    </div>
                </div>

                {/* Links */}
                <div>
                    <h3 className="text-white font-medium mb-6">Explore</h3>
                    <ul className="space-y-4 text-sm">
                        <li><a href="#" className="hover:text-white transition-colors">Destinations</a></li>
                        <li><a href="#" className="hover:text-white transition-colors">Collections</a></li>
                        <li><a href="#" className="hover:text-white transition-colors">Last Minute</a></li>
                        <li><a href="#" className="hover:text-white transition-colors">Experiences</a></li>
                    </ul>
                </div>

                {/* Company */}
                <div>
                    <h3 className="text-white font-medium mb-6">Company</h3>
                    <ul className="space-y-4 text-sm">
                        <li><a href="#" className="hover:text-white transition-colors">About Us</a></li>
                        <li><a href="#" className="hover:text-white transition-colors">Careers</a></li>
                        <li><a href="#" className="hover:text-white transition-colors">Press</a></li>
                        <li><a href="#" className="hover:text-white transition-colors">Contact</a></li>
                    </ul>
                </div>

                {/* Newsletter */}
                <div>
                    <h3 className="text-white font-medium mb-6">Newsletter</h3>
                    <p className="text-sm mb-4">Subscribe for exclusive offers and travel inspiration.</p>
                    <div className="flex bg-green-900 rounded-lg overflow-hidden border border-green-800 focus-within:border-white transition-colors">
                        <input
                            type="email"
                            placeholder="Your email"
                            className="bg-transparent px-4 py-3 outline-none text-white w-full placeholder-green-400"
                        />
                        <button className="px-4 bg-white text-green-950 font-medium hover:bg-gray-100 transition-colors">
                            Join
                        </button>
                    </div>
                </div>
            </div>

            <div className="container mx-auto px-6 pt-12 mt-12 border-t border-green-900 text-sm text-center md:text-left flex flex-col md:flex-row justify-between items-center">
                <p>&copy; 2026 Heavenly Stays. All rights reserved.</p>
                <div className="flex gap-8 mt-4 md:mt-0">
                    <a href="#" className="hover:text-white">Privacy Policy</a>
                    <a href="#" className="hover:text-white">Terms of Service</a>
                </div>
            </div>
        </footer>
    );
};

export default Footer;
