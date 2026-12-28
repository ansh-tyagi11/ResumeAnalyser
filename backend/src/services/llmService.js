import ai from "../config/gemini.js";
import fs from "fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const promptDirectory = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../prompts');

const readPrompt = (file) =>
    fs.readFileSync(
        path.join(promptDirectory, file),
        "utf-8"
    );

const CORE = readPrompt("Core.md");

const ANALYSIS_SYSTEM = `${CORE}\n\n${readPrompt("Analysis.md")}`;
const MATCH_SYSTEM = `${CORE}\n\n${readPrompt("JobMatch.md")}`;


export const PROMPT_VERSION = "v2";

export const MODEL =
    process.env.GEMINI_MODEL ||
    process.env.LLM_MODEL ||
    "gemini-2.5-flash";

const SKILLS = [
    "javascript", "typescript", "react", "next.js", "node.js",
    "express", "mongodb", "mongoose", "tailwind", "html", "css",
    "python", "java", "c++", "sql", "postgresql", "mysql",
    "redis", "docker", "kubernetes", "aws", "git",
    "github actions", "ci/cd", "rest api", "graphql", "jwt",
    "django", "flask", "fastapi", "tensorflow", "pytorch",
    "pandas", "numpy", "linux", "redux", "websocket",
];

const ALIASES = {
    "reactjs": "react",
    "react.js": "react",
    "nodejs": "node.js",
    "node": "node.js",
    "nextjs": "next.js",
    "expressjs": "express",
    "express.js": "express",
    "mongo": "mongodb",
    "postgres": "postgresql",
    "restful": "rest api",
    "rest apis": "rest api",
};

const esc = (s) =>
    s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

export const compact = (text, max) => {
    if (typeof text !== "string") {
        throw new TypeError("Text must be a string");
    }

    return text
        .replace(/\r/g, "")
        .replace(/[ \t]+/g, " ")
        .replace(/\n{3,}/g, "\n\n")
        .trim()
        .slice(0, max);
};

export function findSkills(text) {
    const normalized = String(text || "").toLowerCase();
    const found = new Set();

    for (const term of [...SKILLS, ...Object.keys(ALIASES)]) {
        const regex = new RegExp(
            `(^|[^a-z0-9+#])${esc(term)}($|[^a-z0-9+#])`,
            "i"
        );

        if (regex.test(normalized)) {
            found.add(ALIASES[term] || term);
        }
    }

    return [...found];
}

export function resumeFacts(text) {
    const lower = text.toLowerCase();

    const lines = text
        .split("\n")
        .map((line) => line.trim())
        .filter(Boolean);

    const bullets = lines.filter((line) =>
        /^[-\u2022*]/.test(line)
    );

    const sections = [
        "summary",
        "skills",
        "experience",
        "projects",
        "education",
        "certifications",
    ].filter((section) =>
        new RegExp(`^\\s*${section}`, "im").test(text)
    );

    return {
        wordCount: text.split(/\s+/).filter(Boolean).length,
        sections,
        hasEmail: /[\w.+-]+@[\w-]+\.[\w.]+/.test(text),
        hasPhone: /\+?\d[\d\s()-]{8,}\d/.test(text),
        hasLinkedIn: lower.includes("linkedin.com"),
        hasGitHub: lower.includes("github.com"),
        bullets: bullets.length,
        bulletsWithNumbers: bullets.filter((line) =>
            /\d/.test(line)
        ).length,
        skillsFound: findSkills(text),
    };
}

const PRIORITY = {
    type: "string",
    enum: ["low", "medium", "high"],
};

const SCORE = {
    type: "integer",
    minimum: 0,
    maximum: 100,
};

const STRS = {
    type: "array",
    items: { type: "string" },
};

const ANALYSIS_TOOL = {
    name: "submit_analysis",
    description: "Return structured resume analysis results.",

    parameters: {
        type: "object",
        properties: {
            overAllScore: SCORE,

            scores: {
                type: "object",
                properties: {
                    atsCompatibility: SCORE,
                    skills: SCORE,
                    experience: SCORE,
                    formatting: SCORE,
                },
                required: [
                    "atsCompatibility",
                    "skills",
                    "experience",
                    "formatting",
                ],
            },

            summary: { type: "string" },

            extractedSkills: STRS,
            missingSkills: STRS,

            suggestions: {
                type: "array",
                items: {
                    type: "object",
                    properties: {
                        category: {
                            type: "string",
                            enum: [
                                "skills",
                                "experience",
                                "education",
                                "projects",
                                "formatting",
                                "general",
                            ],
                        },

                        title: { type: "string" },
                        description: { type: "string" },
                        priority: PRIORITY,
                    },

                    required: [
                        "category",
                        "title",
                        "description",
                        "priority",
                    ],
                },
            },
        },

        required: [
            "overAllScore",
            "scores",
            "summary",
            "extractedSkills",
            "missingSkills",
            "suggestions",
        ],
    },
};

const MATCH_TOOL = {
    name: "submit_match",
    description: "Return structured job matching results.",

    parameters: {
        type: "object",

        properties: {
            job: {
                type: "object",

                properties: {
                    title: { type: "string" },
                    company: { type: "string" },
                    location: { type: "string" },

                    jobType: {
                        type: "string",
                        enum: [
                            "full-time",
                            "part-time",
                            "contract",
                            "internship",
                            "remote",
                            "other",
                        ],
                    },
                },

                required: [
                    "title",
                    "company",
                    "location",
                    "jobType",
                ],
            },

            overallScore: SCORE,

            dimensions: {
                type: "object",

                properties: {
                    skillsMatch: SCORE,
                    keywordMatch: SCORE,
                    experienceMatch: SCORE,
                },

                required: [
                    "skillsMatch",
                    "keywordMatch",
                    "experienceMatch",
                ],
            },

            matchedSkills: STRS,
            missingSkills: STRS,
            matchedRequirements: STRS,
            missingRequirements: STRS,

            summary: { type: "string" },

            recommendations: {
                type: "array",

                items: {
                    type: "object",

                    properties: {
                        title: { type: "string" },
                        description: { type: "string" },
                        priority: PRIORITY,

                        category: {
                            type: "string",
                            enum: [
                                "skills",
                                "keywords",
                                "experience",
                                "projects",
                                "education",
                                "formatting",
                                "other",
                            ],
                        },
                    },

                    required: [
                        "title",
                        "description",
                        "priority",
                        "category",
                    ],
                },
            },
        },

        required: [
            "job",
            "overallScore",
            "dimensions",
            "matchedSkills",
            "missingSkills",
            "matchedRequirements",
            "missingRequirements",
            "summary",
            "recommendations",
        ],
    },
};

const clamp = (value) =>
    Math.max(0, Math.min(100, Math.round(Number(value) || 0)));

const safeArray = (value) =>
    Array.isArray(value) ? value : [];

const safeString = (value, fallback = "") =>
    typeof value === "string" ? value : fallback;

const validateInput = (value, name) => {
    if (typeof value !== "string" || !value.trim()) {
        throw new Error(`${name} is required`);
    }
};

async function callModel({ system, tool, content, maxTokens = 1500, }) {
    const response = await ai.models.generateContent({
        model: MODEL,

        config: {
            systemInstruction: system,

            maxOutputTokens: maxTokens,

            tools: [
                {
                    functionDeclarations: [
                        {
                            name: tool.name,
                            description: tool.description,
                            parameters: tool.parameters,
                        },
                    ],
                },
            ],

            toolConfig: {
                functionCallingConfig: {
                    mode: "ANY",
                    allowedFunctionNames: [tool.name],
                },
            },
        },

        contents: [
            {
                role: "user",
                parts: [{ text: content }],
            },
        ],
    });

    const functionCall =
        response.functionCalls?.find(
            (call) => call.name === tool.name
        );

    if (!functionCall?.args) {
        throw new Error(
            `Gemini did not return ${tool.name} function call`
        );
    }

    return {
        data: functionCall.args,
        usage: response.usageMetadata || null,
    };
}

export async function analyzeResume({ resumeText, targetRole = "Software developer", }) {
    validateInput(resumeText, "Resume text");

    const text = compact(resumeText, 12000);

    if (!text) {
        throw new Error("Resume text cannot be empty");
    }

    const facts = resumeFacts(text);

    const { data, usage } = await callModel({
        system: ANALYSIS_SYSTEM,
        tool: ANALYSIS_TOOL,

        content: `
        TARGET_ROLE:
        ${targetRole}
        
        RESUME_FACTS:
        ${JSON.stringify(facts)}
        
        RESUME:
        ${text}
        `,

        maxTokens: 2500,
    });

    const scores = data.scores || {};

    return {
        update: {
            status: "completed",

            overallScore: clamp(data.overAllScore),

            scores: {
                atsCompatibility: clamp(scores.atsCompatibility),
                skills: clamp(scores.skills),
                experience: clamp(scores.experience),
                formatting: clamp(scores.formatting),
            },

            summary: safeString(data.summary),

            extractedSkills: safeArray(data.extractedSkills),
            missingSkills: safeArray(data.missingSkills),

            suggestions: safeArray(data.suggestions).map((item) => ({
                category: item.category || "general",
                title: safeString(item.title),
                description: safeString(item.description),
                priority: item.priority || "medium",
            })),

            modelName: MODEL,
            promptVersion: PROMPT_VERSION,
            completedAt: new Date(),
        },

        usage,
    };
}

export async function matchJob({ resumeText, jobDescription, }) {
    validateInput(resumeText, "Resume text");
    validateInput(jobDescription, "Job description");

    const resume = compact(resumeText, 10000);
    const jd = compact(jobDescription, 8000);

    if (!resume || !jd) {
        throw new Error(
            "Resume and job description cannot be empty"
        );
    }

    const resumeSkills = new Set(findSkills(resume));
    const jdSkills = findSkills(jd);

    const matchedSkills = jdSkills.filter((skill) =>
        resumeSkills.has(skill)
    );

    const missingSkills = jdSkills.filter((skill) =>
        !resumeSkills.has(skill)
    );

    const hints = {
        jdSkills,
        inResume: matchedSkills,
        notInResume: missingSkills,

        dictionaryOverlapPct: jdSkills.length
            ? Math.round(
                (matchedSkills.length / jdSkills.length) * 100
            )
            : null,
    };

    const { data, usage } = await callModel({
        system: MATCH_SYSTEM,
        tool: MATCH_TOOL,

        content: `
        SKILL_ANALYSIS_HINTS:
        ${JSON.stringify(hints)}

        JOB_DESCRIPTION:
        ${jd}

        RESUME:
        ${resume}
        `,

        maxTokens: 2500,
    });

    const dimensions = data.dimensions || {};
    const job = data.job || {};

    return {
        update: {
            status: "completed",

            "job.title": safeString(job.title),
            "job.company": safeString(job.company),
            "job.location": safeString(job.location),
            "job.jobType": job.jobType || "other",

            overallScore: clamp(data.overallScore),

            dimensions: {
                skillsMatch: clamp(dimensions.skillsMatch),
                keywordMatch: clamp(dimensions.keywordMatch),
                experienceMatch: clamp(dimensions.experienceMatch),
            },

            matchedSkills: safeArray(data.matchedSkills),
            missingSkills: safeArray(data.missingSkills),

            matchedRequirements: safeArray(
                data.matchedRequirements
            ),

            missingRequirements: safeArray(
                data.missingRequirements
            ),

            summary: safeString(data.summary),

            recommendations: safeArray(
                data.recommendations
            ).map((item) => ({
                title: safeString(item.title),
                description: safeString(item.description),
                priority: item.priority || "medium",
                category: item.category || "other",
            })),

            modelName: MODEL,
            promptVersion: PROMPT_VERSION,
            completedAt: new Date(),
        },

        usage,
    };
}
