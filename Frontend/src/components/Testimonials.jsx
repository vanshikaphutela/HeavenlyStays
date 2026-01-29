import React from 'react';
import { Star } from 'lucide-react';

const testimonials = [
    {
        id: 1,
        name: "Sarah Jenkins",
        location: "London, UK",
        text: "Absolutely magical. The villa was even more beautiful than the photos. A perfect escape from the city.",
        rating: 5,
    },
    {
        id: 2,
        name: "Michael Chen",
        location: "Singapore",
        text: "Heavenly Stays lives up to its name. The service was impeccable and the location was breathtaking.",
        rating: 5,
    },
    {
        id: 3,
        name: "Emma Wood",
        location: "Sydney, Australia",
        text: "I've never felt so relaxed. The attention to detail in the property design was stunning. Highly recommend!",
        rating: 5,
    }
];

const Testimonials = () => {
    return (
        <section className="py-24 bg-white">
            <div className="container mx-auto px-6">
                <div className="text-center mb-16">
                    <h2 className="text-sm font-bold text-green-800 tracking-widest uppercase mb-3">Guest Reviews</h2>
                    <h2 className="text-4xl md:text-5xl font-serif text-green-950">Memories Made in Paradise</h2>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
                    {testimonials.map((t) => (
                        <div key={t.id} className="bg-[#FDFCF8] p-8 rounded-2xl shadow-sm border border-gray-100 hover:shadow-lg transition-shadow">
                            <div className="flex gap-1 text-yellow-500 mb-6">
                                {[...Array(t.rating)].map((_, i) => (
                                    <Star key={i} size={20} fill="currentColor" />
                                ))}
                            </div>
                            <p className="text-gray-600 italic mb-8 leading-relaxed">"{t.text}"</p>
                            <div className="border-t border-gray-200 pt-6">
                                <h4 className="font-serif font-bold text-lg text-green-900">{t.name}</h4>
                                <span className="text-sm text-gray-500">{t.location}</span>
                            </div>
                        </div>
                    ))}
                </div>
            </div>
        </section>
    );
};

export default Testimonials;
