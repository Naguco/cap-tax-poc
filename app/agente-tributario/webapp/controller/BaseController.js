sap.ui.define([
    "sap/ui/core/mvc/Controller",
    "sap/m/MessageBox",
    "sap/m/MessageToast",
    "agente/tributario/model/formatter",
    "agente/tributario/model/models",
    "agente/tributario/model/aiParser",
    "agente/tributario/service/CaseService"
], function (
    Controller,
    MessageBox,
    MessageToast,
    formatter,
    models,
    aiParser,
    CaseService
) {
    "use strict";

    /**
     * Returns a Promise that resolves after a given delay in milliseconds.
     * @param {number} iMs
     * @returns {Promise<void>}
     */
    function waitMs(iMs) {
        return new Promise(function (resolve) {
            setTimeout(resolve, iMs);
        });
    }

    return Controller.extend("agente.tributario.controller.BaseController", {

        formatter: formatter,

        /**
         * Returns the component router instance.
         * @returns {sap.f.routing.Router}
         */
        getRouter: function () {
            return this.getOwnerComponent().getRouter();
        },

        /**
         * Returns the shared JSONModel named "app".
         * @returns {sap.ui.model.json.JSONModel}
         */
        getAppModel: function () {
            return this.getOwnerComponent().getModel("app");
        },

        /**
         * Returns the default OData V4 model.
         * @returns {sap.ui.model.odata.v4.ODataModel}
         */
        getODataModel: function () {
            return this.getOwnerComponent().getModel();
        },

        /**
         * Reads a localized string from the i18n ResourceBundle.
         * @param {string} sKey
         * @param {Array<string>} [aArgs]
         * @returns {string}
         */
        getText: function (sKey, aArgs) {
            var oModel = this.getOwnerComponent().getModel("i18n");
            if (!oModel) {
                return sKey;
            }
            var oBundle = oModel.getResourceBundle();
            return oBundle.getText(sKey, aArgs);
        },

        /**
         * Copies text to the system clipboard and displays a toast notification.
         * @param {string} sText
         */
        copyTextToClipboard: function (sText) {
            var sToastMsg = this.getText("msgCopied");
            if (navigator.clipboard && navigator.clipboard.writeText) {
                navigator.clipboard.writeText(sText || "").then(function () {
                    MessageToast.show(sToastMsg);
                });
                return;
            }
            MessageToast.show(sToastMsg);
        },

        /**
         * Validates a typed Case ID, verifies existence, and starts full retrieval & analysis.
         * @param {string} sRawCaseId
         */
        startCaseByInput: function (sRawCaseId) {
            var sCaseId = (sRawCaseId || "").trim();
            if (!sCaseId) {
                MessageBox.warning("Por favor, introduzca el identificador del caso a analizar.");
                return;
            }

            var that = this;
            CaseService.fetchCaseById(this.getODataModel(), sCaseId).then(function (oCase) {
                if (!oCase) {
                    MessageBox.error(
                        "No se encontró ningún caso con el identificador «" + sCaseId + "».",
                        { title: "Caso no encontrado" }
                    );
                    return;
                }
                that.executeAiWorkflow(oCase.caseId, oCase.taxpayerName);
            });
        },

        /**
         * Populates the AI Analysis panel from a stored AnalysisHistory record.
         * @param {object} oHistoryRecord
         */
        populateAiPanelFromHistory: function (oHistoryRecord) {
            var oAppModel = this.getAppModel();
            var sPlazo = "en_plazo";
            if (oHistoryRecord.status === "fuera_plazo") {
                sPlazo = "fuera_plazo";
            }

            var oParsed = aiParser.parseSummary(oHistoryRecord.summary || "");

            oAppModel.setProperty("/aiPanel/busy", false);
            oAppModel.setProperty("/aiPanel/hasResult", true);
            oAppModel.setProperty("/aiPanel/caseId", oHistoryRecord.caseId || "");
            oAppModel.setProperty("/aiPanel/taxpayerName", oHistoryRecord.taxpayerName || "");
            oAppModel.setProperty("/aiPanel/status", oHistoryRecord.status || "completado");
            oAppModel.setProperty("/aiPanel/plazo", sPlazo);
            oAppModel.setProperty("/aiPanel/rawSummary", oHistoryRecord.summary || "");
            oAppModel.setProperty("/aiPanel/executiveSummary", oParsed.executiveSummary);
            oAppModel.setProperty("/aiPanel/executiveParagraphs", oParsed.executiveParagraphs);
            oAppModel.setProperty("/aiPanel/keyPoints", oParsed.keyPoints);
        },

        /**
         * Orchestrates case retrieval, plazo verification, document check, and AI summary.
         * @param {string} sCaseId
         * @param {string} [sKnownTaxpayerName]
         * @returns {Promise<void>}
         */
        executeAiWorkflow: function (sCaseId, sKnownTaxpayerName) {
            var oAppModel = this.getAppModel();
            var oComponent = this.getOwnerComponent();
            var aCases = oAppModel.getProperty("/cases") || [];
            var oTargetCase = oAppModel.getProperty("/currentCase");

            if (!oTargetCase || oTargetCase.caseId !== sCaseId) {
                for (var i = 0; i < aCases.length; i++) {
                    if (aCases[i].caseId === sCaseId) {
                        oTargetCase = aCases[i];
                        break;
                    }
                }
            }

            var sTaxpayerName = sKnownTaxpayerName || (oTargetCase ? oTargetCase.taxpayerName : "");
            var aSteps = models.createDefaultPipelineSteps();
            aSteps[0].status = "active";

            oAppModel.setProperty("/layout", "ThreeColumnsMidExpanded");
            oAppModel.setProperty("/selectedCaseId", sCaseId);
            oAppModel.setProperty("/aiPanel/busy", true);
            oAppModel.setProperty("/aiPanel/hasResult", false);
            oAppModel.setProperty("/aiPanel/caseId", sCaseId);
            oAppModel.setProperty("/aiPanel/taxpayerName", sTaxpayerName);
            oAppModel.setProperty("/aiPanel/progressPercent", 22);
            oAppModel.setProperty("/aiPanel/currentStageLabel", "Comprobando si el caso está en plazo...");
            oAppModel.setProperty("/aiPanel/steps", aSteps);

            this.getRouter().navTo("caseAnalysis", { caseId: sCaseId });

            var pBackendCall = CaseService.invokeAnalyzeCase(sCaseId);

            return waitMs(320).then(function () {
                return pBackendCall;
            }).then(function (oResult) {
                if (oResult.plazo === "fuera_plazo") {
                    oAppModel.setProperty("/aiPanel/steps/0/status", "stopped");
                    oAppModel.setProperty("/aiPanel/steps/1/status", "skipped");
                    oAppModel.setProperty("/aiPanel/steps/2/status", "skipped");
                    oAppModel.setProperty("/aiPanel/steps/3/status", "skipped");
                    oAppModel.setProperty("/aiPanel/progressPercent", 100);
                    oAppModel.setProperty("/aiPanel/currentStageLabel", "Caso fuera de plazo");
                    return waitMs(350).then(function () {
                        return oResult;
                    });
                }

                oAppModel.setProperty("/aiPanel/steps/0/status", "done");
                oAppModel.setProperty("/aiPanel/steps/1/status", "active");
                oAppModel.setProperty("/aiPanel/progressPercent", 50);
                oAppModel.setProperty("/aiPanel/currentStageLabel", "Recuperando documentos del caso...");

                return waitMs(300).then(function () {
                    oAppModel.setProperty("/aiPanel/steps/1/status", "done");
                    oAppModel.setProperty("/aiPanel/steps/2/status", "active");
                    oAppModel.setProperty("/aiPanel/progressPercent", 76);
                    oAppModel.setProperty("/aiPanel/currentStageLabel", "Extrayendo texto de documentos PDF / DOCX...");
                    return waitMs(300);
                }).then(function () {
                    oAppModel.setProperty("/aiPanel/steps/2/status", "done");
                    oAppModel.setProperty("/aiPanel/steps/3/status", "active");
                    oAppModel.setProperty("/aiPanel/progressPercent", 94);
                    oAppModel.setProperty("/aiPanel/currentStageLabel", "Generando resumen ejecutivo...");
                    return waitMs(300);
                }).then(function () {
                    oAppModel.setProperty("/aiPanel/steps/3/status", "done");
                    oAppModel.setProperty("/aiPanel/progressPercent", 100);
                    return oResult;
                });
            }).then(function (oResult) {
                var oParsed = aiParser.parseSummary(oResult.summary || "");

                oAppModel.setProperty("/aiPanel/busy", false);
                oAppModel.setProperty("/aiPanel/hasResult", true);
                oAppModel.setProperty("/aiPanel/status", oResult.status);
                oAppModel.setProperty("/aiPanel/plazo", oResult.plazo);
                oAppModel.setProperty("/aiPanel/rawSummary", oResult.summary || "");
                oAppModel.setProperty("/aiPanel/executiveSummary", oParsed.executiveSummary);
                oAppModel.setProperty("/aiPanel/executiveParagraphs", oParsed.executiveParagraphs);
                oAppModel.setProperty("/aiPanel/keyPoints", oParsed.keyPoints);

                return oComponent.refreshPortfolioData();
            }).then(function () {
                if (oAppModel.getProperty("/currentCase/caseId") === sCaseId) {
                    oAppModel.setProperty("/currentCase/hasAiRun", true);
                }
            }).catch(function (oError) {
                oAppModel.setProperty("/aiPanel/busy", false);
                MessageBox.error(
                    "No se pudo completar el análisis del caso:\n" + (oError.message || String(oError)),
                    { title: "Error de Análisis" }
                );
            });
        }
    });
});
