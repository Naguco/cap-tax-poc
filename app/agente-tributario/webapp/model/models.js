sap.ui.define([
    "sap/ui/model/json/JSONModel",
    "sap/ui/Device"
], function (JSONModel, Device) {
    "use strict";

    /**
     * Builds the 4-stage case retrieval and analysis pipeline steps.
     * @returns {Array<object>}
     */
    function createDefaultPipelineSteps() {
        return [
            {
                stepNumber: 1,
                title: "Verificación de Plazo",
                subtitle: "Comprobando si el caso se encuentra en plazo o fuera de plazo",
                status: "pending",
                icon: "sap-icon://lateness"
            },
            {
                stepNumber: 2,
                title: "Recuperación Documental",
                subtitle: "Consultando los documentos asociados al caso",
                status: "pending",
                icon: "sap-icon://inspection"
            },
            {
                stepNumber: 3,
                title: "Lectura de Archivos (PDF / DOCX)",
                subtitle: "Extrayendo contenido de declaraciones y notificaciones",
                status: "pending",
                icon: "sap-icon://pdf-attachment"
            },
            {
                stepNumber: 4,
                title: "Generación de Resumen Ejecutivo",
                subtitle: "Sintetizando toda la información del caso con IA",
                status: "pending",
                icon: "sap-icon://ai"
            }
        ];
    }

    /**
     * Creates the one-way UI5 Device model.
     * @returns {sap.ui.model.json.JSONModel}
     */
    function createDeviceModel() {
        var oModel = new JSONModel(Device);
        oModel.setDefaultBindingMode("OneWay");
        return oModel;
    }

    /**
     * Creates the shared reactive application state JSONModel.
     * @returns {sap.ui.model.json.JSONModel}
     */
    function createAppViewModel() {
        return new JSONModel({
            layout: "TwoColumnsMidExpanded",
            busyWorklist: false,
            busyDetail: false,
            caseIdQuery: "",
            inlineCaseIdQuery: "",
            selectedCaseId: "",
            worklistTab: "all",
            searchQuery: "",
            sortKey: "recent",
            cases: [],
            filteredCases: [],
            history: [],
            counts: {
                total: 0,
                inTime: 0,
                expired: 0
            },
            currentCase: null,
            documents: [],
            docStats: {
                total: 0,
                presentCount: 0,
                requiredTotal: 0,
                requiredPresent: 0,
                missingRequiredCount: 0,
                completenessPercent: 0,
                completenessText: "",
                completenessState: "None"
            },
            aiPanel: {
                busy: false,
                hasResult: false,
                caseId: "",
                taxpayerName: "",
                status: "",
                plazo: "",
                rawSummary: "",
                executiveSummary: "",
                executiveParagraphs: [],
                keyPoints: [],
                progressPercent: 0,
                currentStageLabel: "",
                steps: createDefaultPipelineSteps()
            }
        });
    }

    return {
        createDeviceModel: createDeviceModel,
        createAppViewModel: createAppViewModel,
        createDefaultPipelineSteps: createDefaultPipelineSteps
    };
});
