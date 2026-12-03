sap.ui.define([
    "sap/ui/core/mvc/Controller",
    "sap/m/MessageBox"
], function (Controller, MessageBox) {
    "use strict";

    // ---------------------------------------------------------------------------
    // Helpers
    // ---------------------------------------------------------------------------

    /**
     * Convert markdown **bold** syntax to <strong> tags so that
     * sap.m.FormattedText renders it correctly.
     */
    function markdownToHtml(text) {
        if (!text) { return ""; }
        // Replace **text** with <strong>text</strong>
        var html = text.replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>");
        // Replace newlines with <br/> for readability
        html = html.replace(/\n/g, "<br/>");
        return html;
    }

    // ---------------------------------------------------------------------------
    // Controller
    // ---------------------------------------------------------------------------

    return Controller.extend("agente.tributario.controller.CaseAnalysis", {

        onInit: function () {
            // Nothing to initialise on start — app JSONModel is already set up
            // in manifest.json
        },

        // -----------------------------------------------------------------------
        // Public API called by History controller
        // -----------------------------------------------------------------------

        /**
         * Populates the detail view from a stored AnalysisHistory record.
         * Does NOT re-run analysis.
         *
         * @param {object} oData  Plain object from the OData binding context
         */
        showHistoryEntry: function (oData) {
            var oAppModel = this.getOwnerComponent().getModel("app");

            // Parse missingDocuments — stored as a JSON string in the entity
            var aMissing = [];
            if (oData.missingDocuments) {
                try {
                    aMissing = JSON.parse(oData.missingDocuments);
                } catch (e) {
                    aMissing = [];
                }
            }

            // Reconstruct a minimal currentCase object from history fields
            var oCurrentCase = {
                taxpayerName:   oData.taxpayerName || "",
                caseId:         oData.caseId || "",
                nif:            "",
                caseTypeName:   "",
                taxConcept:     "",
                taxPeriod:      "",
                disputedAmount: "",
                priority:       "",
                collectionStatus: "",
                assignedInspector: "",
                taxDomicile:    "",
                filingDate:     "",
                deadlineDate:   "",
                assessmentAmount: "",
                penaltyAmount:  "",
                authorizedRepresentative: "",
                legalBasis:     ""
            };

            // Determine plazo from history status
            var sPlazo = (oData.status === "fuera_plazo") ? "fuera_plazo" : "en_plazo";

            oAppModel.setProperty("/state",          "HISTORY_VIEW");
            oAppModel.setProperty("/plazo",          sPlazo);
            oAppModel.setProperty("/currentCase",    oCurrentCase);
            oAppModel.setProperty("/caseIdInput",    oData.caseId || "");
            oAppModel.setProperty("/summaryHtml",    markdownToHtml(oData.summary));
            oAppModel.setProperty("/missingDocs",    aMissing);
            oAppModel.setProperty("/hasMissingDocs", aMissing.length > 0);
            oAppModel.setProperty("/documents",      []);
            oAppModel.setProperty("/analysisResult", oData);
        },

        // -----------------------------------------------------------------------
        // Analyze action
        // -----------------------------------------------------------------------

        onAnalyze: function () {
            var oAppModel = this.getOwnerComponent().getModel("app");
            var sCaseId   = (oAppModel.getProperty("/caseIdInput") || "").trim();

            if (!sCaseId) {
                MessageBox.warning("Por favor, introduzca un número de expediente.");
                return;
            }

            oAppModel.setProperty("/busy",           true);
            oAppModel.setProperty("/state",          "LOADING_CASE");
            oAppModel.setProperty("/currentCase",    null);
            oAppModel.setProperty("/analysisResult", null);
            oAppModel.setProperty("/plazo",          null);
            oAppModel.setProperty("/documents",      []);
            oAppModel.setProperty("/missingDocs",    []);
            oAppModel.setProperty("/hasMissingDocs", false);
            oAppModel.setProperty("/summaryHtml",    "");

            this._callAnalyzeCase(sCaseId)
                .then(this._onAnalysisSuccess.bind(this, sCaseId))
                .catch(this._onAnalysisError.bind(this))
                .finally(function () {
                    oAppModel.setProperty("/busy", false);
                });
        },

        /**
         * Calls the CAP action endpoint using fetch().
         * URL: POST /case-service/analyzeCase
         * Body: { "caseId": "..." }
         *
         * @param  {string} sCaseId
         * @returns {Promise<object>}  Resolved with { status, plazo, summary, missing, analysisId }
         */
        _callAnalyzeCase: function (sCaseId) {
            return fetch("/case-service/analyzeCase", {
                method:  "POST",
                headers: { "Content-Type": "application/json" },
                body:    JSON.stringify({ caseId: sCaseId })
            }).then(function (oResponse) {
                if (!oResponse.ok) {
                    return oResponse.json().then(function (oErr) {
                        var sMsg = (oErr && oErr.error && oErr.error.message)
                            ? oErr.error.message
                            : "Error HTTP " + oResponse.status;
                        throw new Error(sMsg);
                    });
                }
                return oResponse.json();
            }).then(function (oJson) {
                // CAP wraps action results in { value: { ... } }
                return oJson.value !== undefined ? oJson.value : oJson;
            });
        },

        /**
         * Handle a successful analyzeCase response.
         * Fetches the Case entity for display, then fetches CaseDocuments.
         *
         * @param {string} sCaseId
         * @param {object} oResult  { status, plazo, summary, missing, analysisId }
         */
        _onAnalysisSuccess: function (sCaseId, oResult) {
            var oAppModel = this.getOwnerComponent().getModel("app");

            // Determine UI state from plazo
            var sState = (oResult.plazo === "fuera_plazo") ? "FUERA_PLAZO" : "SHOWING_RESULT";

            oAppModel.setProperty("/analysisResult", oResult);
            oAppModel.setProperty("/plazo",          oResult.plazo);
            oAppModel.setProperty("/summaryHtml",    markdownToHtml(oResult.summary));
            oAppModel.setProperty("/missingDocs",    oResult.missing || []);
            oAppModel.setProperty("/hasMissingDocs", !!(oResult.missing && oResult.missing.length > 0));
            oAppModel.setProperty("/state",          sState);

            // Fetch the full Case entity for the header / details form
            var aPromises = [
                this._fetchCase(sCaseId)
            ];
            if (oResult.plazo === "en_plazo") {
                aPromises.push(this._fetchDocuments(sCaseId));
            }

            Promise.all(aPromises).then(function (aResults) {
                if (aResults[0]) {
                    oAppModel.setProperty("/currentCase", aResults[0]);
                }
                if (aResults[1]) {
                    oAppModel.setProperty("/documents", aResults[1]);
                }
            }.bind(this));
        },

        _onAnalysisError: function (oError) {
            MessageBox.error(
                "Error al analizar el expediente:\n" + (oError.message || oError),
                { title: "Error de Análisis" }
            );
        },

        // -----------------------------------------------------------------------
        // Data fetchers
        // -----------------------------------------------------------------------

        /**
         * Fetch a single Case entity by caseId.
         * @param  {string} sCaseId
         * @returns {Promise<object|null>}
         */
        _fetchCase: function (sCaseId) {
            return fetch("/case-service/Cases('" + encodeURIComponent(sCaseId) + "')", {
                headers: { "Accept": "application/json" }
            }).then(function (oResponse) {
                if (!oResponse.ok) { return null; }
                return oResponse.json();
            }).then(function (oJson) {
                if (!oJson) { return null; }
                return oJson.value !== undefined ? oJson.value : oJson;
            }).catch(function () { return null; });
        },

        /**
         * Fetch all CaseDocuments for a given caseId.
         * @param  {string} sCaseId
         * @returns {Promise<Array>}
         */
        _fetchDocuments: function (sCaseId) {
            var sFilter = "$filter=caseId eq '" + encodeURIComponent(sCaseId) + "'";
            return fetch("/case-service/CaseDocuments?" + sFilter, {
                headers: { "Accept": "application/json" }
            }).then(function (oResponse) {
                if (!oResponse.ok) { return []; }
                return oResponse.json();
            }).then(function (oJson) {
                if (!oJson) { return []; }
                return Array.isArray(oJson.value) ? oJson.value : (Array.isArray(oJson) ? oJson : []);
            }).catch(function () { return []; });
        }

    });
});
