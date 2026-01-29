import React, { useState, useEffect } from 'react';
import { motion, useAnimation } from 'framer-motion';
import stay1 from '../assets/stay1.png';
import stay2 from '../assets/stay2.png';
import stay3 from '../assets/stay3.png';
import stay4 from '../assets/stay4.png';

const stays = [
    { id: 1, image: stay1, title: "Azure Beachfront", location: "Maldives" },
    { id: 2, image: stay2, title: "Alpine Sanctuary", location: "Swiss Alps" },
    { id: 3, image: stay3, title: "Tropical Haven", location: "Bali, Indonesia" },
    { id: 4, image: stay4, title: "Backwater Bliss", location: "Kerala, India" },
    { id: 5, image: stay2, title: "Alpine Sanctuary", location: "Swiss Alps" },
    { id: 6, image: stay4, title: "Backwater Bliss", location: "Kerala, India" },
];

const Hero = () => {
    const [rotation, setRotation] = useState(0);

    // Auto-rotate
    useEffect(() => {
        const interval = setInterval(() => {
            setRotation(prev => prev - 60); // Rotate 60 degrees (360 / 6 items)
        }, 4000);
        return () => clearInterval(interval);
    }, []);

    return (
        <section className="relative min-h-screen bg-[#FDFCF8] overflow-hidden flex flex-col justify-center pt-20">
            {/* Background Ambience */}
            <div className="absolute top-0 left-0 w-full h-full opacity-30 pointer-events-none">
                <div className="absolute top-[-10%] right-[-10%] w-[500px] h-[500px] bg-green-200 blur-[120px] rounded-full mix-blend-multiply"></div>
                <div className="absolute bottom-[-10%] left-[-10%] w-[500px] h-[500px] bg-teal-200 blur-[120px] rounded-full mix-blend-multiply"></div>
            </div>

            <div className="container mx-auto px-6 grid grid-cols-1 lg:grid-cols-2 gap-12 items-center relative z-10">

                {/* Text Content */}
                <div className="text-left space-y-8">
                    <motion.div
                        initial={{ opacity: 0, x: -50 }}
                        animate={{ opacity: 1, x: 0 }}
                        transition={{ duration: 0.8, delay: 1.2 }}
                    >
                        <h2 className="text-green-800 font-bold tracking-widest uppercase text-sm mb-4">
                            Discover Serenity
                        </h2>
                        <h1 className="text-5xl md:text-7xl font-serif text-green-950 leading-tight mb-6">
                            Find Your <br />
                            <span className="italic relative inline-block">
                                Heavenly
                                <svg className="absolute w-full h-3 -bottom-1 left-0 text-green-400 opacity-60" viewBox="0 0 100 10" preserveAspectRatio="none">
                                    <path d="M0 5 Q 50 10 100 5" stroke="currentColor" strokeWidth="2" fill="none" />
                                </svg>
                            </span> Stay
                        </h1>
                        <p className="text-gray-600 text-lg leading-relaxed max-w-md">
                            "The world is a book, and those who do not travel read only one page."
                            <br /><br />
                            Escape the ordinary. Immerse yourself in nature's embrace, where luxury meets tranquility.
                            Let the rhythm of the waves and the whisper of the wind be your only schedule.
                        </p>
                    </motion.div>

                    <motion.button
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: 0.8, delay: 1.4 }}
                        className="bg-green-800 text-white px-8 py-4 rounded-full text-lg font-medium hover:bg-green-900 transition-all shadow-lg hover:shadow-green-900/30 transform hover:-translate-y-1"
                    >
                        Explore Locations
                    </motion.button>
                </div>

                {/* 3D Carousel */}
                <div className="relative h-[450px] w-full flex items-center justify-center perspective-[1000px]">
                    <div
                        className="relative w-[240px] h-[340px] preserve-3d transition-transform duration-[1500ms] ease-[cubic-bezier(0.25,0.1,0.25,1)]"
                        style={{
                            transformStyle: 'preserve-3d',
                            transform: `rotateY(${rotation}deg)`
                        }}
                    >
                        {stays.map((stay, index) => {
                            const angle = index * 60; // 6 items distributed over 360 deg

                            return (
                                <div
                                    key={index}
                                    className="absolute inset-0 w-full h-full rounded-2xl overflow-hidden shadow-2xl border-4 border-white/50"
                                    style={{
                                        transform: `rotateY(${angle}deg) translateZ(350px)`,
                                        backfaceVisibility: 'hidden'
                                    }}
                                >
                                    {/* Front Face content (visible when facing viewer? No, backface hidden handles rear) */}
                                    <div className="relative w-full h-full bg-gray-900">
                                        <img src={stay.image} alt={stay.title} className="w-full h-full object-cover" />
                                        <div className="absolute bottom-0 left-0 w-full p-6 bg-gradient-to-t from-black/80 to-transparent text-white">
                                            <h3 className="text-2xl font-serif">{stay.title}</h3>
                                            <p className="text-gray-300 text-sm">{stay.location}</p>
                                        </div>
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                </div>
            </div>
        </section>
    );
};

export default Hero;
