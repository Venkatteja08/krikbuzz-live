const Match = require("../models/Match");
const Ball = require("../models/Ball");

const getMatches = async (req, res) => {

    try {

        const matches = await Match.find();

        return res.status(200).json({ matches });

    } catch (error) {

        console.error(error.message);

        return res.status(500).json({
            message: "Unable to fetch matches"
        });
    }
};

const getBalls = async (req, res) => {

    try {

        const { id } = req.params;

        const since = Number(req.query.since ?? 0);

        if (!Number.isSafeInteger(since) || since < 0) {

            return res.status(400).json({
                message: "Invalid sequence number"
            });
        }

        const match = await Match.findOne({
            matchId: id
        });

        if (!match) {

            return res.status(404).json({
                message: "Match not found"
            });
        }

        // NEW: Construct query dynamically

        const filter = {
            matchId: id,
            seq: {
                $gt: since
            }
        };

        // NEW: Optional cycle filter

        if (req.query.cycle !== undefined) {

            const cycle = Number(req.query.cycle);

            if (!Number.isSafeInteger(cycle) || cycle < 1) {

                return res.status(400).json({
                    message: "Invalid cycle number"
                });
            }

            filter.cycle = cycle;
        }

        // NEW: Optional upper sequence limit

        if (req.query.until !== undefined) {

            const until = Number(req.query.until);

            if (
                !Number.isSafeInteger(until) ||
                until < since
            ) {

                return res.status(400).json({
                    message: "Invalid upper sequence number"
                });
            }

            filter.seq.$lte = until;
        }

        const balls = await Ball.find(filter)
            .sort({ seq: 1 })
            .lean();

        return res.status(200).json({ balls });

    } catch (error) {

        console.error(error.message);

        return res.status(500).json({
            message: "Unable to fetch balls"
        });
    }
};

module.exports = {
    getMatches,
    getBalls
};