sap.ui.define([], function () {
    "use strict";

    /**
     * Classifies a section header into summary, keyPoints, or ignored sections.
     * @param {string} sHeader
     * @returns {string}
     */
    function classifySectionHeader(sHeader) {
        var sNormalized = sHeader.toLowerCase();
        if (sNormalized.indexOf("resumen") !== -1 || sNormalized.indexOf("ejecutivo") !== -1) {
            return "summary";
        }
        if (sNormalized.indexOf("puntos") !== -1 || sNormalized.indexOf("clave") !== -1 || sNormalized.indexOf("hechos") !== -1) {
            return "keyPoints";
        }
        if (
            sNormalized.indexOf("argumento") !== -1 ||
            sNormalized.indexOf("legal") !== -1 ||
            sNormalized.indexOf("derecho") !== -1 ||
            sNormalized.indexOf("normativa") !== -1 ||
            sNormalized.indexOf("fundamento") !== -1 ||
            sNormalized.indexOf("recomendac") !== -1 ||
            sNormalized.indexOf("pendiente") !== -1 ||
            sNormalized.indexOf("actuaci") !== -1
        ) {
            return "ignored";
        }
        return "other";
    }

    /**
     * Strips markdown bold/bullet markers from a single line.
     * @param {string} sLine
     * @returns {string}
     */
    function cleanLineText(sLine) {
        return sLine
            .replace(/\*\*(.+?)\*\*/g, "$1")
            .replace(/^[-*•]\s+/, "")
            .replace(/^\d+[.)]\s+/, "")
            .trim();
    }

    /**
     * Parses AI markdown text into multi-paragraph executive summary and key points,
     * deliberately omitting legal arguments and recommendations.
     *
     * @param {string} sMarkdown
     * @returns {object}
     */
    function parseSummary(sMarkdown) {
        var oResult = {
            executiveSummary: "",
            executiveParagraphs: [],
            keyPoints: []
        };

        if (!sMarkdown || !sMarkdown.trim()) {
            return oResult;
        }

        var aLines = sMarkdown.split(/\r?\n/);
        var sCurrentBucket = "summary";
        var aCurrentParagraphLines = [];

        function flushParagraph() {
            if (aCurrentParagraphLines.length > 0) {
                var sJoined = aCurrentParagraphLines.join(" ").trim();
                if (sJoined) {
                    oResult.executiveParagraphs.push({ text: sJoined });
                }
                aCurrentParagraphLines = [];
            }
        }

        for (var i = 0; i < aLines.length; i++) {
            var sRawLine = aLines[i].trim();

            if (!sRawLine) {
                if (sCurrentBucket === "summary") {
                    flushParagraph();
                }
                continue;
            }

            var bIsHeading =
                /^#{1,4}\s+/.test(sRawLine) ||
                /^\*\*[^*]+\*\*\s*:?$/.test(sRawLine) ||
                /^\d+[.)]\s*\*\*[^*]+\*\*/.test(sRawLine);

            if (bIsHeading) {
                flushParagraph();
                var sHeaderClean = sRawLine
                    .replace(/^#{1,4}\s+/, "")
                    .replace(/\*\*/g, "")
                    .replace(/\(MOCK\)/gi, "")
                    .trim();
                var sClassified = classifySectionHeader(sHeaderClean);
                if (sClassified !== "other") {
                    sCurrentBucket = sClassified;
                }
                continue;
            }

            var sCleanItem = cleanLineText(sRawLine);
            if (!sCleanItem) {
                continue;
            }

            if (sCurrentBucket === "summary") {
                aCurrentParagraphLines.push(sCleanItem);
            } else if (sCurrentBucket === "keyPoints") {
                oResult.keyPoints.push({ text: sCleanItem });
            }
        }

        flushParagraph();

        var aPlainParagraphs = [];
        for (var p = 0; p < oResult.executiveParagraphs.length; p++) {
            aPlainParagraphs.push(oResult.executiveParagraphs[p].text);
        }
        oResult.executiveSummary = aPlainParagraphs.join("\n\n");

        return oResult;
    }

    return {
        parseSummary: parseSummary
    };
});
