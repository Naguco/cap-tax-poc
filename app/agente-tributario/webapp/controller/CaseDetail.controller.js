sap.ui.define([
    "agente/tributario/controller/BaseController",
    "agente/tributario/service/CaseService"
], function (BaseController, CaseService) {
    "use strict";

    /**
     * Computes document audit completeness statistics for the ProgressIndicator.
     * @param {Array<object>} aDocs
     * @returns {object}
     */
    function computeDocumentStats(aDocs) {
        var iTotal = aDocs.length;
        var iPresent = 0;
        var iRequiredTotal = 0;
        var iRequiredPresent = 0;

        for (var i = 0; i < aDocs.length; i++) {
            if (aDocs[i].present) {
                iPresent += 1;
            }
            if (aDocs[i].requiredField) {
                iRequiredTotal += 1;
                if (aDocs[i].present) {
                    iRequiredPresent += 1;
                }
            }
        }

        var iMissingRequired = iRequiredTotal - iRequiredPresent;
        var iPercent = 100;
        if (iTotal > 0) {
            iPercent = Math.round((iPresent / iTotal) * 100);
        } else {
            iPercent = 0;
        }

        var sState = "Success";
        var sText = "Documentación completa";
        if (iTotal === 0) {
            sState = "Information";
            sText = "Sin documentos registrados";
        } else if (iMissingRequired > 0) {
            sState = "Warning";
            sText = "Faltan documentos requeridos (" + iMissingRequired + ")";
        }

        return {
            total: iTotal,
            presentCount: iPresent,
            requiredTotal: iRequiredTotal,
            requiredPresent: iRequiredPresent,
            missingRequiredCount: iMissingRequired,
            completenessPercent: iPercent,
            completenessText: sText,
            completenessState: sState
        };
    }

    return BaseController.extend("agente.tributario.controller.CaseDetail", {

        onInit: function () {
            var oRouter = this.getRouter();
            oRouter.getRoute("caseDetail").attachPatternMatched(this._onCaseRouteMatched, this);
            oRouter.getRoute("caseAnalysis").attachPatternMatched(this._onCaseRouteMatched, this);
        },

        /**
         * Loads Case entity and CaseDocuments when route matches.
         * @param {sap.ui.base.Event} oEvent
         */
        _onCaseRouteMatched: function (oEvent) {
            var sRouteName = oEvent.getParameter("name");
            var sCaseId = oEvent.getParameter("arguments").caseId;
            if (!sCaseId) {
                return;
            }

            var oAppModel = this.getAppModel();
            var oCurrent = oAppModel.getProperty("/currentCase");

            if (!oCurrent || oCurrent.caseId !== sCaseId) {
                this._loadCaseDossier(sCaseId, sRouteName === "caseAnalysis");
            } else if (sRouteName === "caseAnalysis" && !oAppModel.getProperty("/aiPanel/busy")) {
                this._ensureAiPanelMatchesCase(sCaseId);
            }
        },

        /**
         * Fetches full case details and documents for sCaseId via OData V4.
         * @param {string} sCaseId
         * @param {boolean} bRestoreAiIfAvailable
         */
        _loadCaseDossier: function (sCaseId, bRestoreAiIfAvailable) {
            var oAppModel = this.getAppModel();
            var oODataModel = this.getODataModel();
            var that = this;

            oAppModel.setProperty("/busyDetail", true);

            Promise.all([
                CaseService.fetchCaseById(oODataModel, sCaseId),
                CaseService.fetchCaseDocuments(oODataModel, sCaseId),
                CaseService.fetchAnalysisHistory(oODataModel)
            ]).then(function (aResults) {
                var oCase = aResults[0];
                var aDocs = aResults[1] || [];
                var aAllHistory = aResults[2] || [];

                var oLatestRecord = null;
                for (var i = 0; i < aAllHistory.length; i++) {
                    if (aAllHistory[i].caseId === sCaseId) {
                        oLatestRecord = aAllHistory[i];
                        break;
                    }
                }

                if (oCase) {
                    oCase.hasAiRun = Boolean(oLatestRecord);
                    oAppModel.setProperty("/currentCase", oCase);
                }

                oAppModel.setProperty("/documents", aDocs);
                oAppModel.setProperty("/docStats", computeDocumentStats(aDocs));
                oAppModel.setProperty("/busyDetail", false);

                if (bRestoreAiIfAvailable && oLatestRecord && !oAppModel.getProperty("/aiPanel/busy")) {
                    if (oAppModel.getProperty("/aiPanel/caseId") !== sCaseId || !oAppModel.getProperty("/aiPanel/hasResult")) {
                        that.populateAiPanelFromHistory(oLatestRecord);
                    }
                }
            }).catch(function () {
                oAppModel.setProperty("/busyDetail", false);
            });
        },

        /**
         * Restores the most recent history entry for sCaseId if available in memory.
         * @param {string} sCaseId
         */
        _ensureAiPanelMatchesCase: function (sCaseId) {
            var oAppModel = this.getAppModel();
            if (oAppModel.getProperty("/aiPanel/caseId") === sCaseId && oAppModel.getProperty("/aiPanel/hasResult")) {
                return;
            }
            var aHistory = oAppModel.getProperty("/history") || [];
            for (var i = 0; i < aHistory.length; i++) {
                if (aHistory[i].caseId === sCaseId) {
                    this.populateAiPanelFromHistory(aHistory[i]);
                    return;
                }
            }
        },

        /**
         * Allows typing a new Case ID directly inside the Case header and analyzing immediately.
         */
        onInlineCaseSubmit: function () {
            var oAppModel = this.getAppModel();
            var sQuery = oAppModel.getProperty("/inlineCaseIdQuery");
            oAppModel.setProperty("/inlineCaseIdQuery", "");
            this.startCaseByInput(sQuery);
        },

        /**
         * Launches the live case analysis workflow for the active case.
         */
        onRunAiAnalysis: function () {
            var sCaseId = this.getAppModel().getProperty("/currentCase/caseId");
            if (sCaseId) {
                this.executeAiWorkflow(sCaseId);
            }
        },

        /**
         * Re-opens the third column AI panel when already computed.
         */
        onShowAiPanel: function () {
            var sCaseId = this.getAppModel().getProperty("/currentCase/caseId");
            if (sCaseId) {
                this.getRouter().navTo("caseAnalysis", { caseId: sCaseId });
            }
        },

        /**
         * Returns to the direct Case ID launcher screen.
         */
        onNavBackToWelcome: function () {
            this.getRouter().navTo("welcome");
        }
    });
});
