import History from "../models/history.model.js";

export const getHistory = async (req, res) => {
    try {
        const userId = req.user.id;
        const history = await History.find({ userId }).sort({ createdAt: -1 });
        res.status(200).json(history);
    } catch (error) {
        console.error(error);
        res.status(500).json({ error: "Internal server error" });
    }
};
