sap.ui.define([
    "sap/ui/core/UIComponent",
    "sap/ui/model/json/JSONModel"
], function (UIComponent, JSONModel) {
    "use strict";

    return UIComponent.extend("agente.tributario.Component", {

        metadata: {
            manifest: "json"
        },

        init: function () {
            UIComponent.prototype.init.apply(this, arguments);

            // Initialise app state model here to guarantee starting values.
            // Declaring it in manifest.json settings.data is unreliable for
            // boolean/null values across UI5 versions.
            var oAppModel = new JSONModel({
                state:          "IDLE",
                caseIdInput:    "",
                busy:           false,
                currentCase:    null,
                analysisResult: null,
                plazo:          null,
                documents:      [],
                missingDocs:    [],
                hasMissingDocs: false,
                summaryHtml:    ""
            });
            this.setModel(oAppModel, "app");
        }
    });
});
