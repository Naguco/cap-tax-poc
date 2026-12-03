sap.ui.define([
    "agente/tributario/controller/BaseController"
], function (BaseController) {
    "use strict";

    return BaseController.extend("agente.tributario.controller.App", {

        onInit: function () {
            this.getRouter().attachRouteMatched(this._onRouteMatched, this);
        },

        /**
         * Synchronizes FlexibleColumnLayout columns with the active route.
         * @param {sap.ui.base.Event} oEvent
         */
        _onRouteMatched: function (oEvent) {
            var sRouteName = oEvent.getParameter("name");
            var oArgs = oEvent.getParameter("arguments") || {};
            var oAppModel = this.getAppModel();

            if (sRouteName === "welcome") {
                oAppModel.setProperty("/selectedCaseId", "");
                oAppModel.setProperty("/layout", "TwoColumnsMidExpanded");
                return;
            }

            if (sRouteName === "caseDetail") {
                oAppModel.setProperty("/selectedCaseId", oArgs.caseId || "");
                oAppModel.setProperty("/layout", "TwoColumnsMidExpanded");
                return;
            }

            if (sRouteName === "caseAnalysis") {
                oAppModel.setProperty("/selectedCaseId", oArgs.caseId || "");
                var sCurrentLayout = oAppModel.getProperty("/layout");
                if (sCurrentLayout !== "EndColumnFullScreen") {
                    oAppModel.setProperty("/layout", "ThreeColumnsMidExpanded");
                }
            }
        },

        /**
         * Keeps app model layout property synchronized when user resizes columns.
         * @param {sap.ui.base.Event} oEvent
         */
        onStateChange: function (oEvent) {
            var sLayout = oEvent.getParameter("layout");
            if (sLayout) {
                this.getAppModel().setProperty("/layout", sLayout);
            }
        }
    });
});
