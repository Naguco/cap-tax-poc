sap.ui.define([
    "agente/tributario/controller/BaseController"
], function (BaseController) {
    "use strict";

    return BaseController.extend("agente.tributario.controller.AiCopilot", {

        /**
         * Toggles the AI panel between 3-column mode and full screen.
         */
        onToggleFullScreen: function () {
            var oAppModel = this.getAppModel();
            var sCurrent = oAppModel.getProperty("/layout");
            if (sCurrent === "EndColumnFullScreen") {
                oAppModel.setProperty("/layout", "ThreeColumnsMidExpanded");
            } else {
                oAppModel.setProperty("/layout", "EndColumnFullScreen");
            }
        },

        /**
         * Closes the third column and returns to the 2-column Case view.
         */
        onCloseCopilot: function () {
            var sCaseId = this.getAppModel().getProperty("/aiPanel/caseId") ||
                this.getAppModel().getProperty("/selectedCaseId");

            if (sCaseId) {
                this.getRouter().navTo("caseDetail", { caseId: sCaseId });
            } else {
                this.getRouter().navTo("welcome");
            }
        },

        /**
         * Copies the extensive executive summary to the clipboard.
         */
        onCopySummary: function () {
            var oAi = this.getAppModel().getProperty("/aiPanel") || {};
            var sSummary = oAi.executiveSummary || oAi.rawSummary || "";
            var sFullText = "RESUMEN EJECUTIVO — CASO " + (oAi.caseId || "") + " (" + (oAi.taxpayerName || "") + ")\n\n" + sSummary;
            this.copyTextToClipboard(sFullText);
        }
    });
});
