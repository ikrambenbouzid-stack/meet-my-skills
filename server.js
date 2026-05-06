const express = require('express');
const fs = require('fs');

const app = express();

// Create profiles folder if it doesn't exist
if (!fs.existsSync('profiles')) {
    fs.mkdirSync('profiles');
    console.log('✅ Profiles folder created');
}

// Manual CORS
app.use((req, res, next) => {
    res.header('Access-Control-Allow-Origin', '*');
    res.header('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS');
    res.header('Access-Control-Allow-Headers', 'Content-Type');
    if (req.method === 'OPTIONS') {
        return res.sendStatus(200);
    }
    next();
});

app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ limit: '10mb', extended: true }));

// Create users.json if it doesn't exist
if (!fs.existsSync('users.json')) {
    const users = [
        { id: 1, email: "user@example.com", password: "123456" }
    ];
    fs.writeFileSync('users.json', JSON.stringify(users, null, 2));
    console.log('✅ users.json created with default user');
    
    // Create profile for default user
    createDefaultProfile(1, "user@example.com");
}

// Function to create a blank profile for new user
function createProfile(userId, email) {
    const profile = {
        userId: userId,
        email: email,
        fullName: "",
        bio: "",
        skills: [],
        location: "",
        phone: "",
        profilePicture: "",
        coverPicture: "",
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
    };
    
    fs.writeFileSync(`profiles/profile_${userId}.json`, JSON.stringify(profile, null, 2));
    console.log(`📝 Profile created for user ${userId} (${email})`);
    return profile;
}

// Create profile for default user
function createDefaultProfile(userId, email) {
    const profile = {
        userId: userId,
        email: email,
        fullName: "Demo User",
        bio: "This is a demo account",
        skills: ["JavaScript", "HTML", "CSS"],
        location: "Online",
        phone: "",
        profilePicture: "https://ui-avatars.com/api/?background=d4af37&color=05192d&bold=true&size=150&name=Demo+User",
        coverPicture: "",
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
    };
    
    fs.writeFileSync(`profiles/profile_${userId}.json`, JSON.stringify(profile, null, 2));
    console.log(`📝 Default profile created for user ${userId}`);
}

// Helper function to get next user ID
function getNextId(users) {
    if (users.length === 0) return 1;
    return Math.max(...users.map(u => u.id)) + 1;
}

// ============ REGISTER ENDPOINT ============
app.post('/register', (req, res) => {
    const { email, password } = req.body;
    
    console.log('📝 Registration attempt:', email);
    
    if (!email || !password) {
        return res.status(400).json({ success: false, error: "Email and password are required" });
    }
    
    if (!email.includes('@') || !email.includes('.')) {
        return res.status(400).json({ success: false, error: "Please enter a valid email address" });
    }
    
    if (password.length < 4) {
        return res.status(400).json({ success: false, error: "Password must be at least 4 characters" });
    }
    
    const users = JSON.parse(fs.readFileSync('users.json'));
    const existingUser = users.find(u => u.email === email);
    
    if (existingUser) {
        return res.status(400).json({ success: false, error: "Email already registered" });
    }
    
    const newUser = {
        id: getNextId(users),
        email: email,
        password: password
    };
    
    users.push(newUser);
    fs.writeFileSync('users.json', JSON.stringify(users, null, 2));
    
    // Create profile for new user with avatar
    createProfileWithAvatar(newUser.id, email, email.split('@')[0]);
    
    console.log(`✅ New user registered: ${email} (ID: ${newUser.id})`);
    
    res.json({ success: true, message: "Account created successfully!", userId: newUser.id });
});

// Function to create profile with avatar
function createProfileWithAvatar(userId, email, name) {
    const avatarUrl = `https://ui-avatars.com/api/?background=d4af37&color=05192d&bold=true&size=150&name=${encodeURIComponent(name)}`;
    const profile = {
        userId: userId,
        email: email,
        fullName: name,
        bio: "New to Meet My Skills! Ready to share my expertise.",
        skills: [],
        location: "",
        phone: "",
        profilePicture: avatarUrl,
        coverPicture: "",
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
    };
    
    fs.writeFileSync(`profiles/profile_${userId}.json`, JSON.stringify(profile, null, 2));
    console.log(`📝 Profile created for user ${userId} with avatar`);
    return profile;
}

// ============ LOGIN ENDPOINT ============
app.post('/login', (req, res) => {
    const { email, password } = req.body;
    console.log('🔐 Login attempt:', email);
    
    const users = JSON.parse(fs.readFileSync('users.json'));
    const user = users.find(u => u.email === email);
    
    if (user && user.password === password) {
        console.log('✅ Login successful:', email);
        res.json({ success: true, message: "Login successful!", userId: user.id });
    } else {
        console.log('❌ Login failed:', email);
        res.status(401).json({ success: false, error: "Invalid email or password" });
    }
});

// ============ GET PROFILE ============
app.get('/profile/:userId', (req, res) => {
    const userId = req.params.userId;
    const profilePath = `profiles/profile_${userId}.json`;
    
    if (!fs.existsSync(profilePath)) {
        return res.status(404).json({ success: false, error: "Profile not found" });
    }
    
    const profile = JSON.parse(fs.readFileSync(profilePath));
    res.json({ success: true, profile: profile });
});

// ============ UPDATE PROFILE ============
app.put('/profile/:userId', (req, res) => {
    const userId = req.params.userId;
    const profilePath = `profiles/profile_${userId}.json`;
    
    if (!fs.existsSync(profilePath)) {
        return res.status(404).json({ success: false, error: "Profile not found" });
    }
    
    const existingProfile = JSON.parse(fs.readFileSync(profilePath));
    const updatedProfile = {
        ...existingProfile,
        ...req.body,
        userId: parseInt(userId),
        email: existingProfile.email,
        updatedAt: new Date().toISOString()
    };
    
    fs.writeFileSync(profilePath, JSON.stringify(updatedProfile, null, 2));
    console.log(`✏️ Profile updated for user ${userId}`);
    
    res.json({ success: true, message: "Profile updated successfully!", profile: updatedProfile });
});

// ============ ADD SKILL TO PROFILE ============
app.post('/profile/:userId/skills', (req, res) => {
    const userId = req.params.userId;
    const { skill } = req.body;
    const profilePath = `profiles/profile_${userId}.json`;
    
    if (!fs.existsSync(profilePath)) {
        return res.status(404).json({ success: false, error: "Profile not found" });
    }
    
    const profile = JSON.parse(fs.readFileSync(profilePath));
    
    if (!profile.skills.includes(skill)) {
        profile.skills.push(skill);
        profile.updatedAt = new Date().toISOString();
        fs.writeFileSync(profilePath, JSON.stringify(profile, null, 2));
        console.log(`➕ Skill "${skill}" added to user ${userId}`);
    }
    
    res.json({ success: true, profile: profile });
});

// ============ GET ALL PROFILES ============
app.get('/profiles/all', (req, res) => {
    try {
        console.log('📋 Fetching all profiles...');
        
        if (!fs.existsSync('users.json')) {
            return res.json({ success: true, profiles: [] });
        }
        
        const users = JSON.parse(fs.readFileSync('users.json'));
        const allProfiles = [];
        
        for (const user of users) {
            const profilePath = `profiles/profile_${user.id}.json`;
            
            if (fs.existsSync(profilePath)) {
                const profile = JSON.parse(fs.readFileSync(profilePath));
                allProfiles.push({
                    userId: user.id,
                    email: user.email,
                    fullName: profile.fullName || user.email.split('@')[0],
                    bio: profile.bio || "",
                    skills: profile.skills || [],
                    location: profile.location || "",
                    profilePicture: profile.profilePicture || `https://ui-avatars.com/api/?background=d4af37&color=05192d&bold=true&size=150&name=${encodeURIComponent(user.email.split('@')[0])}`
                });
            } else {
                createProfileWithAvatar(user.id, user.email, user.email.split('@')[0]);
                allProfiles.push({
                    userId: user.id,
                    email: user.email,
                    fullName: user.email.split('@')[0],
                    bio: "",
                    skills: [],
                    location: "",
                    profilePicture: `https://ui-avatars.com/api/?background=d4af37&color=05192d&bold=true&size=150&name=${encodeURIComponent(user.email.split('@')[0])}`
                });
            }
        }
        
        console.log(`✅ Returning ${allProfiles.length} profiles`);
        res.json({ success: true, profiles: allProfiles });
        
    } catch (error) {
        console.error('Error in /profiles/all:', error);
        res.status(500).json({ success: false, error: error.message });
    }
});

// ============ CREATE RANDOM PROFILES WITH PHOTOS ============
app.post('/create-random-profiles', (req, res) => {
    try {
        const users = JSON.parse(fs.readFileSync('users.json'));
        
        // Professional names (realistic)
        const firstNames = ["James", "Emma", "Liam", "Sophia", "Noah", "Olivia", "Ethan", "Ava", "Lucas", "Mia", "Alexander", "Isabella", "Michael", "Charlotte", "Daniel", "Amelia", "Matthew", "Harper", "David", "Evelyn", "Joseph", "Abigail", "Samuel", "Emily", "Benjamin", "Elizabeth", "John", "Sofia", "Jonathan", "Avery", "Christopher", "Ella", "Andrew", "Madison", "Gabriel", "Scarlett", "Joshua", "Victoria", "Caleb", "Aria"];
        
        const lastNames = ["Smith", "Johnson", "Williams", "Brown", "Jones", "Garcia", "Miller", "Davis", "Rodriguez", "Martinez", "Anderson", "Taylor", "Thomas", "Moore", "Jackson", "Martin", "Lee", "White", "Harris", "Clark", "Lewis", "Robinson", "Walker", "Hall", "Young", "Allen", "King", "Wright", "Scott", "Green", "Adams", "Baker"];
        
        const skillsList = ["Full-Stack Development", "UI/UX Design", "Digital Marketing", "Data Science", "Mobile App Development", "Cloud Architecture", "DevOps Engineering", "Cybersecurity", "Blockchain Development", "AI & Machine Learning", "Product Management", "Brand Strategy", "SEO Optimization", "Content Creation", "Video Production", "Graphic Design", "Copywriting", "Social Media Management", "Email Marketing", "E-commerce Development", "WordPress Development", "React Expert", "Python Programming", "JavaScript Guru", "Project Management", "Business Consulting", "Financial Planning", "Legal Consulting", "Career Coaching", "Language Translation"];
        
        const locations = ["New York, USA", "London, UK", "Toronto, Canada", "Sydney, Australia", "Berlin, Germany", "Paris, France", "Madrid, Spain", "Milan, Italy", "Amsterdam, Netherlands", "Stockholm, Sweden", "Dubai, UAE", "Singapore", "Tokyo, Japan", "Seoul, South Korea", "Shanghai, China", "Mumbai, India", "Sao Paulo, Brazil", "Mexico City, Mexico", "Cape Town, South Africa", "Cairo, Egypt", "Istanbul, Turkey", "Moscow, Russia"];
        
        const bios = [
            "✨ Award-winning professional with 8+ years of experience",
            "🚀 Helping businesses grow through innovative solutions",
            "💡 Passionate about creating exceptional user experiences",
            "🏆 Top rated expert in my field",
            "🌍 Worked with 50+ clients worldwide",
            "📈 Results-driven professional dedicated to excellence",
            "🎯 Let's bring your vision to life",
            "⭐️ 100% client satisfaction guarantee",
            "🔧 Problem solver with creative approach",
            "🎨 Transforming ideas into reality",
            "💻 Expert in modern web technologies",
            "📊 Data-driven decision maker"
        ];
        
        // Professional cover gradients
        const coverGradients = [
            "linear-gradient(135deg, #667eea 0%, #764ba2 100%)",
            "linear-gradient(135deg, #f093fb 0%, #f5576c 100%)",
            "linear-gradient(135deg, #4facfe 0%, #00f2fe 100%)",
            "linear-gradient(135deg, #43e97b 0%, #38f9d7 100%)",
            "linear-gradient(135deg, #fa709a 0%, #fee140 100%)",
            "linear-gradient(135deg, #a18cd1 0%, #fbc2eb 100%)",
            "linear-gradient(135deg, #ff9a9e 0%, #fecfef 100%)",
            "linear-gradient(135deg, #ffecd2 0%, #fcb69f 100%)"
        ];
        
        function getRandomItem(arr) {
            return arr[Math.floor(Math.random() * arr.length)];
        }
        
        function getRandomItems(arr, count) {
            const shuffled = [...arr];
            for (let i = shuffled.length - 1; i > 0; i--) {
                const j = Math.floor(Math.random() * (i + 1));
                [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
            }
            return shuffled.slice(0, count);
        }
        
        let createdCount = 0;
        let nextId = users.length > 0 ? Math.max(...users.map(u => u.id)) + 1 : 1;
        
        // Create 8 random profiles
        for (let i = 0; i < 8; i++) {
            const firstName = getRandomItem(firstNames);
            const lastName = getRandomItem(lastNames);
            const fullName = `${firstName} ${lastName}`;
            const email = `${firstName.toLowerCase()}.${lastName.toLowerCase()}${Math.floor(Math.random() * 100)}@example.com`;
            const password = "123456";
            const randomSkills = getRandomItems(skillsList, 3);
            const location = getRandomItem(locations);
            const bio = getRandomItem(bios);
            const coverGradient = getRandomItem(coverGradients);
            
            // Generate avatar URL with the person's name (UI Avatars provides nice looking avatars)
            const avatarUrl = `https://ui-avatars.com/api/?background=d4af37&color=0a1a2f&bold=true&size=150&name=${encodeURIComponent(firstName)}+${encodeURIComponent(lastName)}`;
            
            // Check if email already exists
            const existingUser = users.find(u => u.email === email);
            if (!existingUser) {
                const newUser = {
                    id: nextId,
                    email: email,
                    password: password
                };
                users.push(newUser);
                
                // Create profile with photo
                const profile = {
                    userId: nextId,
                    email: email,
                    fullName: fullName,
                    bio: bio,
                    skills: randomSkills,
                    location: location,
                    phone: `+1 ${Math.floor(Math.random() * 900) + 100}-${Math.floor(Math.random() * 900) + 100}-${Math.floor(Math.random() * 9000) + 1000}`,
                    profilePicture: avatarUrl,
                    coverPicture: coverGradient,
                    createdAt: new Date().toISOString(),
                    updatedAt: new Date().toISOString()
                };
                
                fs.writeFileSync(`profiles/profile_${nextId}.json`, JSON.stringify(profile, null, 2));
                console.log(`📝 Random profile created: ${fullName} (ID: ${nextId}) with photo`);
                createdCount++;
                nextId++;
            }
        }
        
        // Save updated users.json
        fs.writeFileSync('users.json', JSON.stringify(users, null, 2));
        
        res.json({ 
            success: true, 
            message: `Created ${createdCount} random profiles with professional avatars! Total users: ${users.length}`,
            totalUsers: users.length
        });
        
    } catch (error) {
        console.error('Error creating random profiles:', error);
        res.status(500).json({ success: false, error: error.message });
    }
});

// ============ SEARCH USERS ============
app.get('/search/users', (req, res) => {
    const { q } = req.query;
    
    if (!q) {
        return res.json({ success: true, users: [] });
    }
    
    const users = JSON.parse(fs.readFileSync('users.json'));
    const searchLower = q.toLowerCase();
    const matchedUsers = [];
    
    for (const user of users) {
        const profilePath = `profiles/profile_${user.id}.json`;
        let fullName = "";
        
        if (fs.existsSync(profilePath)) {
            const profile = JSON.parse(fs.readFileSync(profilePath));
            fullName = profile.fullName || "";
        }
        
        if (user.email.toLowerCase().includes(searchLower) || 
            fullName.toLowerCase().includes(searchLower)) {
            matchedUsers.push({
                id: user.id,
                email: user.email,
                fullName: fullName || user.email.split('@')[0]
            });
        }
    }
    
    res.json({ success: true, users: matchedUsers });
});

// Test endpoint
app.get('/', (req, res) => {
    res.json({ message: "Backend is running with Profile Database!" });
});

// Listen on port 3001
app.listen(3001, () => {
    console.log("🚀 Backend running on http://localhost:3001");
    console.log("📝 Login: user@example.com / 123456");
    console.log("📁 Profiles stored in /profiles folder");
    console.log("✅ Available endpoints:");
    console.log("   - GET  /profiles/all");
    console.log("   - GET  /profile/:userId");
    console.log("   - PUT  /profile/:userId");
    console.log("   - POST /login");
    console.log("   - POST /register");
    console.log("   - POST /create-random-profiles");
});