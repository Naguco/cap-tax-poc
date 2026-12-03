sap.ui.define([
    "agente/tributario/controller/BaseController"
], function (BaseController) {
    "use strict";

    return BaseController.extend("agente.tributario.controller.Welcome", {

        /**
         * Triggered when the analyst enters a Case ID and presses Enter or clicks "Analizar Caso".
         */
        onSubmitCaseId: function () {
            var oAppModel = this.getAppModel();
            var sCaseId = oAppModel.getProperty("/caseIdQuery");
            this.startCaseByInput(sCaseId);
        }
    });
});
