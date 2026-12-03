sap.ui.define([
    "agente/tributario/controller/BaseController",
    "sap/m/MessageToast"
], function (BaseController, MessageToast) {
    "use strict";

    return BaseController.extend("agente.tributario.controller.CaseList", {

        onInit: function () {
            // Analyzed cases list is loaded by Component on startup
        },

        /**
         * Handles switching quick-filter tabs on the analyzed Casos list.
         * @param {sap.ui.base.Event} oEvent
         */
        onTabSelect: function (oEvent) {
            var sKey = oEvent.getParameter("key");
            this.getAppModel().setProperty("/worklistTab", sKey);
            this.getOwnerComponent().applyWorklistFilters();
        },

        /**
         * Live search across analyzed cases.
         * @param {sap.ui.base.Event} oEvent
         */
        onSearchCases: function (oEvent) {
            var sValue = oEvent.getParameter("newValue");
            if (sValue === undefined) {
                sValue = oEvent.getParameter("query") || "";
            }
            this.getAppModel().setProperty("/searchQuery", sValue);
            this.getOwnerComponent().applyWorklistFilters();
        },

        /**
         * Handles sort order menu selection.
         * @param {sap.ui.base.Event} oEvent
         */
        onSortSelect: function (oEvent) {
            var oItem = oEvent.getParameter("item");
            if (!oItem) {
                return;
            }
            this.getAppModel().setProperty("/sortKey", oItem.getKey());
            this.getOwnerComponent().applyWorklistFilters();
            MessageToast.show(oItem.getText());
        },

        /**
         * Reloads analyzed Cases from OData V4 service.
         */
        onRefreshList: function () {
            this.getOwnerComponent().refreshPortfolioData().then(function () {
                MessageToast.show("Casos actualizados");
            });
        },

        /**
         * Opens an already-analyzed case alongside its latest AI summary.
         * @param {sap.ui.base.Event} oEvent
         */
        onCasePress: function (oEvent) {
            var oCtx = oEvent.getSource().getBindingContext("app");
            if (!oCtx) {
                return;
            }
            var oCase = oCtx.getObject();
            var aHistory = this.getAppModel().getProperty("/history") || [];
            for (var i = 0; i < aHistory.length; i++) {
                if (aHistory[i].caseId === oCase.caseId) {
                    this.populateAiPanelFromHistory(aHistory[i]);
                    break;
                }
            }
            this.getRouter().navTo("caseAnalysis", { caseId: oCase.caseId });
        }
    });
});
