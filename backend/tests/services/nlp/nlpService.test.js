import { NLPService } from "../../../src/services/nlp/nlpService";
describe("NLPService", () => {
    let nlpService;
    beforeEach(() => {
        nlpService = new NLPService();
    });
    it("should classify JOURNEY_SEARCH intent correctly (mock)", async () => {
        const result = await nlpService.parseMessage("Get me from Bristol to London");
        expect(result.intent).toBe("JOURNEY_SEARCH");
        expect(result.entities.origin).toBe("Bristol");
        expect(result.entities.destination).toBe("London");
        expect(result.requires_clarification).toBe(false);
    });
    it("should flag missing origin for JOURNEY_SEARCH (mock)", async () => {
        const result = await nlpService.parseMessage("Get me to London");
        expect(result.intent).toBe("JOURNEY_SEARCH");
        expect(result.entities.destination).toBe("London");
        expect(result.requires_clarification).toBe(true);
        expect(result.clarification_message).toBeDefined();
    });
    it("should classify LIVE_STATUS intent correctly (mock)", async () => {
        const result = await nlpService.parseMessage("Is the next train to Euston on time?");
        expect(result.intent).toBe("LIVE_STATUS");
    });
});
//# sourceMappingURL=nlpService.test.js.map