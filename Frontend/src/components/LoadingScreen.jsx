import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import loadingBg from '../assets/loading.png'; // Make sure the path is correct

const LoadingScreen = ({ isLoading }) => {
    return (
        <AnimatePresence>
            {isLoading && (
                <motion.div
                    initial={{ opacity: 1 }}
                    exit={{ opacity: 0, transition: { duration: 1, ease: "easeInOut" } }}
                    className="fixed inset-0 z-[100] flex flex-col items-center justify-center bg-green-900"
                >
                    {/* Background Image with Overlay */}
                    <div className="absolute inset-0 overflow-hidden">
                        <img
                            src={loadingBg}
                            alt="Loading Background"
                            className="w-full h-full object-cover opacity-60 scale-105 animate-slow-zoom"
                        />
                        <div className="absolute inset-0 bg-black/30 backdrop-blur-[2px]"></div>
                    </div>

                    <motion.div
                        initial={{ y: 20, opacity: 0 }}
                        animate={{ y: 0, opacity: 1 }}
                        transition={{ delay: 0.5, duration: 0.8 }}
                        className="relative z-10 text-center"
                    >
                        <h1 className="text-5xl md:text-7xl font-serif text-white font-bold tracking-wide mb-4 drop-shadow-lg">
                            Heavenly Stays
                        </h1>
                        <p className="text-white/90 text-lg md:text-xl font-light tracking-widest uppercase">
                            Your Escape Awaits
                        </p>
                    </motion.div>

                    <motion.div
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        transition={{ delay: 1, duration: 1 }}
                        className="absolute bottom-12 left-0 w-full flex justify-center z-10"
                    >
                        <div className="w-16 h-1 bg-white/20 rounded-full overflow-hidden">
                            <motion.div
                                className="h-full bg-white"
                                initial={{ x: '-100%' }}
                                animate={{ x: '100%' }}
                                transition={{ repeat: Infinity, duration: 1.5, ease: "linear" }}
                            />
                        </div>
                    </motion.div>
                </motion.div>
            )}
        </AnimatePresence>
    );
};

export default LoadingScreen;
