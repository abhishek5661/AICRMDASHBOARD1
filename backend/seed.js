import "dotenv/config";
import dns from "dns";
import mongoose from "mongoose";
import { User } from "./models/User.js";
import { Lead } from "./models/Lead.js";
import { Contact } from "./models/Contact.js";
import { Note } from "./models/Note.js";
import { Task } from "./models/Task.js";

dns.setServers(["8.8.8.8", "1.1.1.1"]);

const MONGO_URI = process.env.MONGODB_URI || process.env.MONGO_URI;

const pick = (arr, i) => arr[i % arr.length];
const daysOffset = (days) => new Date(Date.now() + days * 24 * 60 * 60 * 1000);

const FIRST_NAMES = [
    "Jordan", "Priya", "Marcus", "Elena", "Devon", "Sonia", "Liam", "Hannah",
    "Arjun", "Claire", "Noah", "Maya", "Ethan", "Nadia", "Lucas", "Zara",
    "Caleb", "Meera", "Owen", "Ananya", "Julian", "Tara", "Nathan", "Rohan",
    "Sophia", "Kabir", "Isaac", "Aisha", "Gabriel", "Vikram"
];

const LAST_NAMES = [
    "Blake", "Patel", "Vance", "Rostova", "Brooks", "Kapoor", "Mercer", "Kim",
    "Nair", "Bennett", "Foster", "Sharma", "Hayes", "Alvarez", "Cole", "Malhotra",
    "Reed", "Verma", "Price", "Menon", "Cross", "Iyer", "Ward", "Kulkarni",
    "Lin", "Sethi", "Grant", "Joshi", "Ross", "Bhatia"
];

const COMPANIES = [
    "Northstar Cloud", "Veloce Logistics", "FinEdge Systems", "BluePeak Analytics",
    "Kinetix AI", "Harborline Retail", "Stratos Health", "Apex Foundry",
    "Meridian Ops", "PulseGrid Energy", "Aether Labs", "Cobalt Freight",
    "Lumina Bio", "Summit Commerce", "NexGen Robotics"
];

const TAG_SETS = [
    ["Decision Maker", "Champion"],
    ["Decision Maker"],
    ["Champion"],
    ["Technical Evaluator"],
    ["Executive Sponsor", "Decision Maker"],
    []
];

const seed = async () => {
    if (!MONGO_URI) {
        console.error("Missing MONGO_URI in .env");
        process.exit(1);
    }

    try {
        await mongoose.connect(MONGO_URI);
        console.log("MongoDB connected");

        // 1. Find or create user without touching other accounts
        let demoUser = await User.findOne({ email: "abhishek1@gmail.com" });
        if (!demoUser) {
            demoUser = await User.create({
                name: "Abhishek Singh",
                email: "abhishek1@gmail.com",
                password: "test@1234",
                company: "Time To Program",
                role: "owner",
            });
        } else {
            demoUser.password = "test@1234";
            await demoUser.save();
        }

        const owner = demoUser._id;

        // 2. Clear only this user's existing CRM records
        await Promise.all([
            Lead.deleteMany({ owner }),
            Contact.deleteMany({ owner }),
            Note.deleteMany({ owner }),
            Task.deleteMany({ owner }),
        ]);

        // Read exact enum values directly from your Mongoose schemas
        const leadSources = Lead.schema.path("source")?.enumValues?.length
            ? Lead.schema.path("source").enumValues
            : ["website", "referral", "social", "email", "other"];

        const statuses = Lead.schema.path("status")?.enumValues?.length
            ? Lead.schema.path("status").enumValues
            : ["new", "qualified", "proposal", "won", "lost"];

        const priorities = Lead.schema.path("priority")?.enumValues?.length
            ? Lead.schema.path("priority").enumValues
            : ["low", "medium", "high"];

        // 3. Create 40 Leads spread across all 5 stages and the last 6 months
        const leadPayloads = Array.from({ length: 40 }, (_, i) => {
            const first = pick(FIRST_NAMES, i);
            const last = pick(LAST_NAMES, i * 3);
            const company = pick(COMPANIES, i * 2);
            const status = pick(statuses, i);
            const monthsBack = i % 6;
            const createdAt = daysOffset(-(monthsBack * 28 + (i % 15)));

            return {
                owner,
                name: `${first} ${last}`,
                email: `${first.toLowerCase()}.${last.toLowerCase()}${i}@${company
                    .toLowerCase()
                    .replace(/\s+/g, "")}.com`,
                company,
                status,
                priority: pick(priorities, i + 1),
                source: pick(leadSources, i),
                value: ((i % 12) + 2) * 4500,
                order: Math.floor(i / statuses.length),
                notes: `Evaluating ${company} rollout for Q${(i % 4) + 1}. Key priority is pipeline visibility and team onboarding.`,
                createdAt,
                updatedAt: daysOffset(-(i % 10)),
            };
        });

        const leads = await Lead.insertMany(leadPayloads);

        // 4. Create 26 Contacts
        const contactPayloads = Array.from({ length: 26 }, (_, i) => {
            const first = pick(FIRST_NAMES, i + 4);
            const last = pick(LAST_NAMES, i + 7);
            const company = pick(COMPANIES, i);

            return {
                owner,
                name: `${first} ${last}`,
                email: `${first.toLowerCase()}.${last.toLowerCase()}@${company
                    .toLowerCase()
                    .replace(/\s+/g, "")}.com`,
                phone: `+1 (555) ${String(200 + i).padStart(3, "0")}-${String(1000 + i * 37).slice(0, 4)}`,
                company,
                title: pick(
                    ["VP of Sales", "Head of RevOps", "CTO", "Operations Director", "Founder", "Product Lead"],
                    i
                ),
                tags: pick(TAG_SETS, i),
                favorite: i < 6,
                notes: `Primary stakeholder at ${company}.`,
            };
        });

        const contacts = await Contact.insertMany(contactPayloads);

        // 5. Create 22 Notes (linked to leads, contacts, or standalone)
        const noteTemplates = [
            "Confirmed Q3 budget sign-off is pending final security review.",
            "Champion requested custom onboarding timeline for 45 seats.",
            "Competitor renewal comes up next month—follow up with ROI deck.",
            "Discovery call went well; team currently tracks deals in spreadsheets.",
            "Legal asked for standard MSA and SOC2 documentation.",
            "Decision maker prefers annual billing if we include priority support.",
        ];

        const notePayloads = Array.from({ length: 22 }, (_, i) => ({
            owner,
            content: `${pick(noteTemplates, i)} (Account: ${leads[i % leads.length].company})`,
            pinned: i < 4,
            lead: i % 4 === 3 ? null : leads[i % leads.length]._id,
            contact: i % 2 === 0 ? contacts[i % contacts.length]._id : null,
            createdAt: daysOffset(-(i % 14)),
        }));

        const notes = await Note.insertMany(notePayloads);

        // 6. Create 28 Tasks (overdue, due today, upcoming, and completed)
        const taskStatuses = Task.schema.path("status")?.enumValues?.length
            ? Task.schema.path("status").enumValues
            : ["pending", "in_progress", "completed"];

        const taskPriorities = Task.schema.path("priority")?.enumValues?.length
            ? Task.schema.path("priority").enumValues
            : ["low", "medium", "high"];

        const taskTitles = [
            "Send revised pricing proposal",
            "Follow up on security questionnaire",
            "Schedule executive demo",
            "Share case study and ROI breakdown",
            "Confirm contract redlines with legal",
            "Check in after trial kickoff",
        ];

        const taskPayloads = Array.from({ length: 28 }, (_, i) => {
            const isCompleted = i >= 20;
            const status = isCompleted
                ? taskStatuses[taskStatuses.length - 1]
                : pick(taskStatuses.slice(0, -1), i);

            let dueDate;
            if (i < 5) dueDate = daysOffset(-(i + 1));
            else if (i < 9) dueDate = new Date();
            else dueDate = daysOffset((i % 12) + 1);

            return {
                owner,
                title: `${pick(taskTitles, i)} — ${leads[i % leads.length].company}`,
                description: `Follow-up action item for ${leads[i % leads.length].name}.`,
                dueDate,
                status,
                priority: pick(taskPriorities, i),
                relatedLead: leads[i % leads.length]._id,
                relatedContact: contacts[i % contacts.length]._id,
                completedAt: isCompleted ? daysOffset(-(i % 5)) : null,
            };
        });

        const tasks = await Task.insertMany(taskPayloads);

        console.log(
            `Seeded ${leads.length} leads, ${contacts.length} contacts, ${notes.length} notes, and ${tasks.length} tasks.`
        );
        console.log("Login -> Email: abhishek1@gmail.com | Password: test@1234");
        process.exit(0);
    } catch (err) {
        console.error("Seed failed:", err);
        process.exit(1);
    }
};

seed();