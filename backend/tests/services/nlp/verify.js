import { NLPService } from "../../../src/services/nlp/nlpService.js";
async function verify() {
    const nlpService = new NLPService();
    console.log("Testing JOURNEY_SEARCH...");
    const res1 = await nlpService.parseMessage("Get me from Bristol to London");
    console.log(JSON.stringify(res1, null, 2));
    console.log("\nTesting missing info...");
    const res2 = await nlpService.parseMessage("Get me to London");
    console.log(JSON.stringify(res2, null, 2));
    console.log("\nTesting LIVE_STATUS...");
    const res3 = await nlpService.parseMessage("Is the next train to Euston on time?");
    console.log(JSON.stringify(res3, null, 2));
}
verify().catch(console.error);
//# sourceMappingURL=verify.js.map