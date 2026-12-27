const generateBall = () => {

    const random = Math.random() * 100;

    const outcome = {
        runs: 0,
        extraType: "none",
        extraRuns: 0,
        isWicket: false,
        isLegal: true
    };

    if (random < 5) {
        outcome.extraType = "wide";
        outcome.extraRuns = 1;
        outcome.isLegal = false;

    } else if (random < 7) {
        outcome.extraType = "no-ball";
        outcome.extraRuns = 1;
        outcome.isLegal = false;

    } else if (random < 12) {
        outcome.isWicket = true;

    } else if (random < 37) {
        outcome.runs = 0;

    } else if (random < 67) {
        outcome.runs = 1;

    } else if (random < 80) {
        outcome.runs = 2;

    } else if (random < 82) {
        outcome.runs = 3;

    } else if (random < 94) {
        outcome.runs = 4;

    } else {
        outcome.runs = 6;
    }
    return outcome;

}

module.exports = { generateBall };