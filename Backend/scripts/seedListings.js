const dotenv = require("dotenv");
const mongoose = require("mongoose");
const path = require("node:path");
const connectDB = require("../config/db");
const User = require("../models/User");
const Property = require("../models/Property");

dotenv.config({ path: path.join(__dirname, "..", ".env"), quiet: true });

const DEMO_HOST_EMAIL = "demo-host@heavenlystays.test";

const DESTINATIONS = [
    ["Panaji", "Goa"], ["Calangute", "Goa"], ["Margao", "Goa"], ["Mumbai", "Maharashtra"],
    ["Lonavala", "Maharashtra"], ["Pune", "Maharashtra"], ["Jaipur", "Rajasthan"], ["Udaipur", "Rajasthan"],
    ["Jaisalmer", "Rajasthan"], ["Pushkar", "Rajasthan"], ["Shimla", "Himachal Pradesh"], ["Manali", "Himachal Pradesh"],
    ["Dharamshala", "Himachal Pradesh"], ["Kullu", "Himachal Pradesh"], ["Mussoorie", "Uttarakhand"], ["Nainital", "Uttarakhand"],
    ["Rishikesh", "Uttarakhand"], ["Auli", "Uttarakhand"], ["Kochi", "Kerala"], ["Munnar", "Kerala"],
    ["Alappuzha", "Kerala"], ["Wayanad", "Kerala"], ["Bengaluru", "Karnataka"], ["Coorg", "Karnataka"],
    ["Gokarna", "Karnataka"], ["Hampi", "Karnataka"], ["Ooty", "Tamil Nadu"], ["Kodaikanal", "Tamil Nadu"],
    ["Chennai", "Tamil Nadu"], ["Puducherry", "Puducherry"], ["Hyderabad", "Telangana"], ["Varanasi", "Uttar Pradesh"],
    ["Agra", "Uttar Pradesh"], ["Ayodhya", "Uttar Pradesh"], ["Kolkata", "West Bengal"], ["Darjeeling", "West Bengal"],
    ["Shillong", "Meghalaya"], ["Cherrapunji", "Meghalaya"], ["Kaziranga", "Assam"], ["Guwahati", "Assam"],
    ["Gangtok", "Sikkim"], ["Pelling", "Sikkim"], ["Leh", "Ladakh"], ["Srinagar", "Jammu and Kashmir"],
    ["Gulmarg", "Jammu and Kashmir"], ["Amritsar", "Punjab"], ["Chandigarh", "Chandigarh"], ["Indore", "Madhya Pradesh"],
    ["Bhubaneswar", "Odisha"], ["Puri", "Odisha"]
];

const PROPERTY_TYPES = ["Villa", "Apartment", "Homestay", "Hotel", "Cottage", "Farm stay", "Other"];
const TITLE_STYLES = [
    "Coastal Retreat", "Garden Villa", "Heritage Hideaway", "Hilltop Cottage", "Lakeside House",
    "Skyline Stay", "Forest Lodge", "Serenity Suite", "Sunrise Residence", "Palm Grove Escape"
];
const AMENITY_SETS = [
    ["WiFi", "Kitchen", "Air conditioning", "Parking", "TV", "Balcony"],
    ["WiFi", "Heating", "Kitchen", "Washer", "Workspace", "Power backup"],
    ["WiFi", "Pool", "Parking", "Garden", "Breakfast", "Pet friendly"],
    ["WiFi", "Kitchen", "Air conditioning", "TV", "Washer", "Power backup"],
    ["WiFi", "Heating", "Balcony", "Garden", "Parking", "Workspace"]
];
const DESCRIPTION_STYLES = [
    "Settle into a thoughtfully furnished space with comfortable bedrooms, a welcoming lounge, and room to unwind after a day out.",
    "Enjoy a relaxed stay with bright interiors, a well-equipped kitchen, and a private corner to slow down and recharge.",
    "This inviting retreat pairs practical comforts with a peaceful setting, making it a lovely base for couples, families, or friends.",
    "Spread out across a cosy living area and restful bedrooms, then step outside to enjoy the fresh air and local scenery.",
    "A warm, well-kept home with considered details, useful amenities, and easy access to the neighbourhood's food and sights."
];
const IMAGE_IDS = [
    "photo-1611892440504-42a792e24d32",
    "photo-1613490493576-7fde63acd811",
    "photo-1564013799919-ab600027ffc6",
    "photo-1571896349842-33c89424de2d",
    "photo-1520250497591-112f2f40a3f4",
    "photo-1510798831971-661eb04b3739",
    "photo-1600607687939-ce8a6c25118c",
    "photo-1600210492486-724fe5c67fb0",
    "photo-1600566753086-00f18fb6b3ea",
    "photo-1600585154340-be6161a56a0c",
    "photo-1600607687920-4e2a09cf159d",
    "photo-1600566753190-17f0baa2a6c3"
];

function createListingSeedData(hostId) {
    return DESTINATIONS.map(([city, state], index) => {
        const title = `${city} ${TITLE_STYLES[index % TITLE_STYLES.length]}`;
        const type = PROPERTY_TYPES[index % PROPERTY_TYPES.length];
        const capacity = 2 + (index % 7);
        const nightlyPrice = 2600 + (index % 10) * 450 + Math.floor(index / 10) * 350;

        return {
            host: hostId,
            title,
            description: `${DESCRIPTION_STYLES[index % DESCRIPTION_STYLES.length]} Located in ${city}, ${state}, this ${type.toLowerCase()} accommodates up to ${capacity} guests. Guests can explore nearby cafes, markets, and local attractions, then return to a comfortable, private stay.`,
            location: `${city}, ${state}`,
            state,
            city,
            type,
            price: nightlyPrice,
            rating: Number((4.2 + ((index * 7) % 9) * 0.1).toFixed(1)),
            reviewCount: 12 + ((index * 17) % 189),
            cleaningFee: 500 + (index % 5) * 150,
            capacity,
            amenities: AMENITY_SETS[index % AMENITY_SETS.length],
            addOns: [
                {
                    name: "Breakfast hamper",
                    description: "A locally inspired breakfast hamper for your stay.",
                    price: 450 + (index % 4) * 100,
                    billingUnit: "per_guest_per_night"
                },
                {
                    name: "Flexible late checkout",
                    description: "Request a later checkout time, subject to availability.",
                    price: 700 + (index % 3) * 150,
                    billingUnit: "per_stay"
                }
            ],
            images: [0, 1, 2].map((offset) => {
                const imageId = IMAGE_IDS[(index + offset) % IMAGE_IDS.length];
                return {
                    url: `https://images.unsplash.com/${imageId}?auto=format&fit=crop&w=1400&q=85`
                };
            }),
            active: true
        };
    });
}

async function seedListings() {
    try {
        await connectDB();

        const host = await User.findOneAndUpdate(
            { email: DEMO_HOST_EMAIL },
            { $setOnInsert: { name: "Heavenly Stays Demo Host", email: DEMO_HOST_EMAIL, role: "host" } },
            { returnDocument: "after", upsert: true, setDefaultsOnInsert: true }
        );
        const listings = createListingSeedData(host._id);
        const result = await Property.bulkWrite(listings.map((listing) => ({
            updateOne: {
                filter: { host: host._id, title: listing.title },
                update: { $set: listing },
                upsert: true
            }
        })));

        console.log(`✅ Seeded ${listings.length} listings (${result.upsertedCount} added, ${result.modifiedCount} updated).`);
    } finally {
        await mongoose.disconnect();
    }
}

if (require.main === module) {
    seedListings().catch((error) => {
        console.error("❌ Listing seed failed");
        console.error(error.message);
        process.exitCode = 1;
    });
}

module.exports = { createListingSeedData };
