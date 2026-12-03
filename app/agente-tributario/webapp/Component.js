sap.ui.define([
    "sap/ui/core/UIComponent",
    "agente/tributario/model/models",
    "agente/tributario/model/formatter",
    "agente/tributario/service/CaseService"
], function (UIComponent, models, formatter, CaseService) {
    "use strict";

    /**
     * Safely parses JSON string arrays stored in CAP entities (e.g. missingDocuments).
     * @param {string} sJson
     * @returns {Array}
     */
    function parseJsonArraySafe(sJson) {
        if (!sJson || typeof sJson !== "string") {
            return [];
        }
        var sTrimmed = sJson.trim();
        if (sTrimmed.charAt(0) !== "[") {
            return [];
        }
        try {
            var vParsed = JSON.parse(sTrimmed);
            if (Array.isArray(vParsed)) {
                return vParsed;
            }
            return [];
        } catch (oErr) {
            return [];
        }
    }

    return UIComponent.extend("agente.tributario.Component", {

        metadata: {
            manifest: "json"
        },

        init: function () {
            UIComponent.prototype.init.apply(this, arguments);

            this.setModel(models.createDeviceModel(), "device");
            this.setModel(models.createAppViewModel(), "app");

            this.refreshPortfolioData();
            this.getRouter().initialize();
        },

        /**
         * Loads Cases and AnalysisHistory from CAP OData V4 and populates the left
         * sidebar strictly with cases that have already been analyzed.
         * @returns {Promise<void>}
         */
        refreshPortfolioData: function () {
            var oODataModel = this.getModel();
            var oAppModel = this.getModel("app");
            var that = this;

            oAppModel.setProperty("/busyWorklist", true);

            return Promise.all([
                CaseService.fetchAllCases(oODataModel),
                CaseService.fetchAnalysisHistory(oODataModel)
            ]).then(function (aResults) {
                var aRawCases = aResults[0] || [];
                var aRawHistory = aResults[1] || [];

                that._processAnalyzedCases(aRawCases, aRawHistory);
                oAppModel.setProperty("/busyWorklist", false);
            }).catch(function () {
                oAppModel.setProperty("/busyWorklist", false);
            });
        },

        /**
         * Keeps only analyzed cases for the left sidebar and computes filter counts.
         * @param {Array<object>} aRawCases
         * @param {Array<object>} aRawHistory
         */
        _processAnalyzedCases: function (aRawCases, aRawHistory) {
            var oAppModel = this.getModel("app");
            var oLatestHistoryByCase = {};
            var aEnrichedHistory = [];

            for (var h = 0; h < aRawHistory.length; h++) {
                var oHist = Object.assign({}, aRawHistory[h]);
                oHist.missingArray = parseJsonArraySafe(oHist.missingDocuments);
                oHist.missingCount = oHist.missingArray.length;
                aEnrichedHistory.push(oHist);

                if (!oLatestHistoryByCase[oHist.caseId]) {
                    oLatestHistoryByCase[oHist.caseId] = oHist;
                }
            }

            var iInTime = 0;
            var iExpired = 0;
            var aAnalyzedCases = [];

            for (var i = 0; i < aRawCases.length; i++) {
                var oRawCase = aRawCases[i];
                var oLastRun = oLatestHistoryByCase[oRawCase.caseId];
                if (!oLastRun) {
                    continue;
                }

                var oCase = Object.assign({}, oRawCase);
                var iDays = formatter.calculateDaysRemaining(oCase.deadlineDate);
                var bIsExpired = iDays !== null && iDays < 0;

                oCase.daysRemaining = iDays;
                oCase.isExpired = bIsExpired;
                oCase.hasAiRun = true;
                oCase.lastAiStatus = oLastRun.status || "";
                oCase.lastAnalysisDate = oLastRun.analysisDate || "";

                if (bIsExpired) {
                    iExpired += 1;
                } else {
                    iInTime += 1;
                }

                aAnalyzedCases.push(oCase);
            }

            oAppModel.setProperty("/cases", aAnalyzedCases);
            oAppModel.setProperty("/history", aEnrichedHistory);
            oAppModel.setProperty("/counts", {
                total: aAnalyzedCases.length,
                inTime: iInTime,
                expired: iExpired
            });

            this.applyWorklistFilters();
        },

        /**
         * Filters and sorts the analyzed cases in the left sidebar.
         */
        applyWorklistFilters: function () {
            var oAppModel = this.getModel("app");
            var aCases = oAppModel.getProperty("/cases") || [];
            var sTab = oAppModel.getProperty("/worklistTab") || "all";
            var sQuery = (oAppModel.getProperty("/searchQuery") || "").trim().toLowerCase();
            var sSortKey = oAppModel.getProperty("/sortKey") || "recent";

            var aFiltered = [];
            for (var i = 0; i < aCases.length; i++) {
                var oItem = aCases[i];

                if (sTab === "en_plazo" && oItem.isExpired) {
                    continue;
                }
                if (sTab === "fuera_plazo" && !oItem.isExpired) {
                    continue;
                }

                if (sQuery) {
                    var sHaystack = [
                        oItem.caseId,
                        oItem.nif,
                        oItem.taxpayerName,
                        oItem.taxConcept,
                        oItem.taxPeriod,
                        oItem.caseTypeName
                    ].join(" ").toLowerCase();

                    if (sHaystack.indexOf(sQuery) === -1) {
                        continue;
                    }
                }

                aFiltered.push(oItem);
            }

            aFiltered.sort(function (a, b) {
                if (sSortKey === "amount") {
                    return Number(b.disputedAmount || 0) - Number(a.disputedAmount || 0);
                }
                if (sSortKey === "deadline") {
                    return (a.daysRemaining || 0) - (b.daysRemaining || 0);
                }
                return String(b.lastAnalysisDate || "").localeCompare(String(a.lastAnalysisDate || ""));
            });

            oAppModel.setProperty("/filteredCases", aFiltered);
        }
    });
});
