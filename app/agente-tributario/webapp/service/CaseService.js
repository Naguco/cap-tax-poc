sap.ui.define([
    "sap/ui/model/Filter",
    "sap/ui/model/FilterOperator",
    "sap/ui/model/Sorter"
], function (Filter, FilterOperator, Sorter) {
    "use strict";

    /**
     * Maps OData V4 Context arrays to plain JavaScript objects.
     * @param {Array<sap.ui.model.odata.v4.Context>} aContexts
     * @returns {Array<object>}
     */
    function mapContextsToObjects(aContexts) {
        var aItems = [];
        for (var i = 0; i < aContexts.length; i++) {
            aItems.push(aContexts[i].getObject());
        }
        return aItems;
    }

    /**
     * Fetches all Cases using the OData V4 model.
     * @param {sap.ui.model.odata.v4.ODataModel} oModel
     * @returns {Promise<Array<object>>}
     */
    function fetchAllCases(oModel) {
        var oListBinding = oModel.bindList("/Cases", null, [
            new Sorter("caseId", false)
        ]);
        return oListBinding.requestContexts(0, 200).then(mapContextsToObjects);
    }

    /**
     * Fetches a single Case by ID using OData V4 filter binding.
     * @param {sap.ui.model.odata.v4.ODataModel} oModel
     * @param {string} sCaseId
     * @returns {Promise<object|null>}
     */
    function fetchCaseById(oModel, sCaseId) {
        var oListBinding = oModel.bindList("/Cases", null, null, [
            new Filter("caseId", FilterOperator.EQ, sCaseId)
        ]);
        return oListBinding.requestContexts(0, 1).then(function (aContexts) {
            if (aContexts.length === 0) {
                return null;
            }
            return aContexts[0].getObject();
        });
    }

    /**
     * Fetches CaseDocuments associated with a specific caseId.
     * @param {sap.ui.model.odata.v4.ODataModel} oModel
     * @param {string} sCaseId
     * @returns {Promise<Array<object>>}
     */
    function fetchCaseDocuments(oModel, sCaseId) {
        var oListBinding = oModel.bindList("/CaseDocuments", null, [
            new Sorter("requiredField", true)
        ], [
            new Filter("caseId", FilterOperator.EQ, sCaseId)
        ]);
        return oListBinding.requestContexts(0, 100).then(mapContextsToObjects);
    }

    /**
     * Fetches all AnalysisHistory entries ordered newest-first.
     * @param {sap.ui.model.odata.v4.ODataModel} oModel
     * @returns {Promise<Array<object>>}
     */
    function fetchAnalysisHistory(oModel) {
        var oListBinding = oModel.bindList("/AnalysisHistory", null, [
            new Sorter("analysisDate", true)
        ]);
        return oListBinding.requestContexts(0, 200).then(mapContextsToObjects);
    }

    /**
     * Invokes the CAP unbound action POST /case-service/analyzeCase.
     * @param {string} sCaseId
     * @returns {Promise<object>}
     */
    function invokeAnalyzeCase(sCaseId) {
        return fetch("/case-service/analyzeCase", {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
                "Accept": "application/json"
            },
            body: JSON.stringify({ caseId: sCaseId })
        }).then(function (oResponse) {
            if (!oResponse.ok) {
                return oResponse.json().then(function (oErr) {
                    var sMsg = "Error HTTP " + oResponse.status;
                    if (oErr && oErr.error && oErr.error.message) {
                        sMsg = oErr.error.message;
                    }
                    return Promise.reject(new Error(sMsg));
                });
            }
            return oResponse.json();
        }).then(function (oPayload) {
            if (oPayload && oPayload.value !== undefined) {
                return oPayload.value;
            }
            return oPayload;
        });
    }

    return {
        fetchAllCases: fetchAllCases,
        fetchCaseById: fetchCaseById,
        fetchCaseDocuments: fetchCaseDocuments,
        fetchAnalysisHistory: fetchAnalysisHistory,
        invokeAnalyzeCase: invokeAnalyzeCase
    };
});
