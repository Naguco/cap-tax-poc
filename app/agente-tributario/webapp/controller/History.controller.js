sap.ui.define([
    "sap/ui/core/mvc/Controller",
    "sap/ui/core/Fragment"
], function (Controller, Fragment) {
    "use strict";

    return Controller.extend("agente.tributario.controller.History", {

        onInit: function () {
            // Nothing to initialise — list binding is defined in the view
        },

        /**
         * Called when the user taps a history entry in the master list.
         * Reads the stored analysis record and populates the detail view.
         */
        onHistoryItemPress: function (oEvent) {
            // Support both press (ObjectListItem) and selectionChange (List)
            var oItem = oEvent.getParameter("listItem") || oEvent.getSource();
            var oCtx  = oItem.getBindingContext();

            if (!oCtx) {
                return;
            }

            var oData = oCtx.getObject();

            // Retrieve the CaseAnalysis controller via the SplitApp structure.
            // History view (XMLView) → parent → SplitApp
            var oSplitApp = this.getView().getParent();
            var oCaseAnalysisView = oSplitApp.getDetailPages()[0];
            var oCaseAnalysisCtrl = oCaseAnalysisView.getController();

            if (oCaseAnalysisCtrl && oCaseAnalysisCtrl.showHistoryEntry) {
                oCaseAnalysisCtrl.showHistoryEntry(oData);
            }

            // On phone/tablet: navigate to detail page
            oSplitApp.toDetail(oCaseAnalysisView);
        }

    });
});
