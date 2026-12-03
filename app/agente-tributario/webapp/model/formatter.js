sap.ui.define([], function () {
    "use strict";

    var oCurrencyFormatter = new Intl.NumberFormat("es-ES", {
        style: "currency",
        currency: "EUR",
        minimumFractionDigits: 2,
        maximumFractionDigits: 2
    });

    var oDecimalFormatter = new Intl.NumberFormat("es-ES", {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2
    });

    var oDateFormatter = new Intl.DateTimeFormat("es-ES", {
        day: "2-digit",
        month: "2-digit",
        year: "numeric"
    });

    var oDateTimeFormatter = new Intl.DateTimeFormat("es-ES", {
        day: "2-digit",
        month: "2-digit",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit"
    });

    /**
     * Computes integer day difference from today to an ISO YYYY-MM-DD date.
     * @param {string} sDeadlineDate
     * @returns {number|null}
     */
    function calculateDaysRemaining(sDeadlineDate) {
        if (!sDeadlineDate) {
            return null;
        }
        var aParts = String(sDeadlineDate).split("-");
        if (aParts.length !== 3) {
            return null;
        }
        var oNow = new Date();
        var oTodayUtc = Date.UTC(oNow.getFullYear(), oNow.getMonth(), oNow.getDate());
        var oTargetUtc = Date.UTC(
            parseInt(aParts[0], 10),
            parseInt(aParts[1], 10) - 1,
            parseInt(aParts[2], 10)
        );
        return Math.round((oTargetUtc - oTodayUtc) / 86400000);
    }

    /**
     * Formats numeric values as Spanish EUR currency (e.g. 42.680,00 €).
     * @param {number|string} vAmount
     * @returns {string}
     */
    function formatCurrency(vAmount) {
        var nValue = Number(vAmount);
        if (vAmount === null || vAmount === undefined || vAmount === "" || Number.isNaN(nValue)) {
            return "—";
        }
        return oCurrencyFormatter.format(nValue);
    }

    /**
     * Formats numeric values as Spanish decimal string without currency symbol.
     * @param {number|string} vAmount
     * @returns {string}
     */
    function formatDecimal(vAmount) {
        var nValue = Number(vAmount);
        if (vAmount === null || vAmount === undefined || vAmount === "" || Number.isNaN(nValue)) {
            return "0,00";
        }
        return oDecimalFormatter.format(nValue);
    }

    /**
     * Formats an ISO date string (YYYY-MM-DD) into DD/MM/YYYY.
     * @param {string} sDate
     * @returns {string}
     */
    function formatDate(sDate) {
        if (!sDate) {
            return "—";
        }
        var aParts = String(sDate).split("-");
        if (aParts.length === 3) {
            var oParsed = new Date(
                parseInt(aParts[0], 10),
                parseInt(aParts[1], 10) - 1,
                parseInt(aParts[2], 10)
            );
            return oDateFormatter.format(oParsed);
        }
        var oFallback = new Date(sDate);
        if (Number.isNaN(oFallback.getTime())) {
            return String(sDate);
        }
        return oDateFormatter.format(oFallback);
    }

    /**
     * Formats an ISO timestamp into Spanish DD/MM/YYYY, HH:MM.
     * @param {string} sTimestamp
     * @returns {string}
     */
    function formatDateTime(sTimestamp) {
        if (!sTimestamp) {
            return "—";
        }
        var oDate = new Date(sTimestamp);
        if (Number.isNaN(oDate.getTime())) {
            return String(sTimestamp);
        }
        return oDateTimeFormatter.format(oDate);
    }

    /**
     * Formats case priority code into human-readable Spanish label.
     * @param {string} sPriority
     * @returns {string}
     */
    function formatPriorityText(sPriority) {
        if (!sPriority) {
            return "Sin asignar";
        }
        switch (sPriority.toLowerCase()) {
            case "alta":
                return "Prioridad Alta";
            case "media":
                return "Prioridad Media";
            case "baja":
                return "Prioridad Baja";
            default:
                return sPriority;
        }
    }

    /**
     * Maps priority code to UI5 ValueState.
     * @param {string} sPriority
     * @returns {string}
     */
    function formatPriorityState(sPriority) {
        if (!sPriority) {
            return "None";
        }
        switch (sPriority.toLowerCase()) {
            case "alta":
                return "Error";
            case "media":
                return "Warning";
            case "baja":
                return "Success";
            default:
                return "None";
        }
    }

    /**
     * Formats collection phase code (VOL / EJE).
     * @param {string} sCollectionStatus
     * @returns {string}
     */
    function formatCollectionText(sCollectionStatus) {
        if (!sCollectionStatus) {
            return "—";
        }
        switch (sCollectionStatus.toUpperCase()) {
            case "EJE":
                return "Vía Ejecutiva (EJE)";
            case "VOL":
                return "Período Voluntario (VOL)";
            default:
                return sCollectionStatus;
        }
    }

    /**
     * Maps collection phase code to UI5 ValueState.
     * @param {string} sCollectionStatus
     * @returns {string}
     */
    function formatCollectionState(sCollectionStatus) {
        if (!sCollectionStatus) {
            return "None";
        }
        if (sCollectionStatus.toUpperCase() === "EJE") {
            return "Error";
        }
        if (sCollectionStatus.toUpperCase() === "VOL") {
            return "Information";
        }
        return "None";
    }

    /**
     * Short deadline pill text for case cards.
     * @param {string} sDeadlineDate
     * @returns {string}
     */
    function formatDeadlineShort(sDeadlineDate) {
        var iDays = calculateDaysRemaining(sDeadlineDate);
        if (iDays === null) {
            return "Plazo pendiente";
        }
        if (iDays < 0) {
            return "Fuera de plazo";
        }
        if (iDays === 0) {
            return "Vence hoy";
        }
        return "En plazo · " + iDays + " días";
    }

    /**
     * Banner text for the Case ObjectPage header (using "caso" terminology).
     * @param {string} sDeadlineDate
     * @returns {string}
     */
    function formatDeadlineBannerText(sDeadlineDate) {
        var iDays = calculateDaysRemaining(sDeadlineDate);
        var sFormattedDate = formatDate(sDeadlineDate);
        if (iDays === null) {
            return "Verificando plazo del caso.";
        }
        if (iDays < 0) {
            return "FUERA DE PLAZO: Este caso venció el " +
                sFormattedDate + " (hace " + Math.abs(iDays) + " días).";
        }
        return "EN PLAZO: Este caso dispone de " + iDays +
            " días restantes hasta la fecha límite (" + sFormattedDate + ").";
    }

    /**
     * Maps deadline remaining days to UI5 ValueState / MessageType.
     * @param {string} sDeadlineDate
     * @returns {string}
     */
    function formatDeadlineState(sDeadlineDate) {
        var iDays = calculateDaysRemaining(sDeadlineDate);
        if (iDays === null) {
            return "Information";
        }
        if (iDays < 0) {
            return "Error";
        }
        if (iDays <= 30) {
            return "Warning";
        }
        return "Success";
    }

    /**
     * Maps deadline remaining days to SAP icon.
     * @param {string} sDeadlineDate
     * @returns {string}
     */
    function formatDeadlineIcon(sDeadlineDate) {
        var iDays = calculateDaysRemaining(sDeadlineDate);
        if (iDays === null) {
            return "sap-icon://history";
        }
        if (iDays < 0) {
            return "sap-icon://error";
        }
        return "sap-icon://accept";
    }

    /**
     * Formats AnalysisHistory status code into human-readable badge text.
     * @param {string} sStatus
     * @returns {string}
     */
    function formatAnalysisStatusText(sStatus) {
        if (!sStatus) {
            return "Sin analizar";
        }
        switch (sStatus) {
            case "completado":
                return "Completado";
            case "incompleto":
                return "Docs Faltantes";
            case "fuera_plazo":
                return "Fuera de Plazo";
            default:
                return sStatus;
        }
    }

    /**
     * Maps AnalysisHistory status code to UI5 ValueState.
     * @param {string} sStatus
     * @returns {string}
     */
    function formatAnalysisStatusState(sStatus) {
        if (!sStatus) {
            return "None";
        }
        switch (sStatus) {
            case "completado":
                return "Success";
            case "incompleto":
                return "Warning";
            case "fuera_plazo":
                return "Error";
            default:
                return "Information";
        }
    }

    /**
     * Maps AnalysisHistory status code to SAP icon.
     * @param {string} sStatus
     * @returns {string}
     */
    function formatAnalysisStatusIcon(sStatus) {
        switch (sStatus) {
            case "completado":
                return "sap-icon://message-success";
            case "incompleto":
                return "sap-icon://alert";
            case "fuera_plazo":
                return "sap-icon://decline";
            default:
                return "sap-icon://ai";
        }
    }

    /**
     * Chooses appropriate document icon based on document type or filename.
     * @param {string} sDocType
     * @param {string} sFileName
     * @returns {string}
     */
    function formatDocIcon(sDocType, sFileName) {
        var sCombined = ((sDocType || "") + " " + (sFileName || "")).toLowerCase();
        if (sCombined.indexOf(".docx") !== -1 || sCombined.indexOf("notificación") !== -1 || sCombined.indexOf("notificacion") !== -1) {
            return "sap-icon://doc-attachment";
        }
        if (sCombined.indexOf(".pdf") !== -1 || sCombined.indexOf("declaración") !== -1 || sCombined.indexOf("declaracion") !== -1 || sCombined.indexOf("mod.") !== -1) {
            return "sap-icon://pdf-attachment";
        }
        return "sap-icon://document-text";
    }

    /**
     * Formats document availability text using "caso" terminology.
     * @param {boolean} bPresent
     * @param {boolean} bRequired
     * @returns {string}
     */
    function formatDocStatusText(bPresent, bRequired) {
        if (bPresent) {
            return "Disponible en el caso";
        }
        if (bRequired) {
            return "Faltante (requerido)";
        }
        return "No aportado";
    }

    /**
     * Formats document availability state.
     * @param {boolean} bPresent
     * @param {boolean} bRequired
     * @returns {string}
     */
    function formatDocStatusState(bPresent, bRequired) {
        if (bPresent) {
            return "Success";
        }
        if (bRequired) {
            return "Error";
        }
        return "Warning";
    }

    /**
     * Formats document availability icon.
     * @param {boolean} bPresent
     * @param {boolean} bRequired
     * @returns {string}
     */
    function formatDocStatusIcon(bPresent, bRequired) {
        if (bPresent) {
            return "sap-icon://accept";
        }
        if (bRequired) {
            return "sap-icon://error";
        }
        return "sap-icon://question-mark";
    }

    /**
     * Formats authorized representative fallback.
     * @param {string} sRepresentative
     * @returns {string}
     */
    function formatRepresentative(sRepresentative) {
        if (sRepresentative && sRepresentative.trim()) {
            return sRepresentative;
        }
        return "Sin representante asignado";
    }

    /**
     * Formats pipeline step state.
     * @param {string} sStepStatus
     * @returns {string}
     */
    function formatPipelineStepState(sStepStatus) {
        switch (sStepStatus) {
            case "done":
                return "Success";
            case "active":
                return "Information";
            case "skipped":
                return "Warning";
            case "stopped":
                return "Error";
            default:
                return "None";
        }
    }

    /**
     * Formats pipeline step label.
     * @param {string} sStepStatus
     * @returns {string}
     */
    function formatPipelineStepLabel(sStepStatus) {
        switch (sStepStatus) {
            case "done":
                return "Completado";
            case "active":
                return "En curso...";
            case "skipped":
                return "Omitido";
            case "stopped":
                return "Fuera de plazo";
            default:
                return "En espera";
        }
    }

    /**
     * Generates avatar initials from taxpayer name.
     * @param {string} sName
     * @returns {string}
     */
    function formatInitials(sName) {
        if (!sName) {
            return "CA";
        }
        var sClean = sName.replace(/,/g, " ").trim();
        var aWords = sClean.split(/\s+/);
        if (aWords.length >= 2) {
            return (aWords[0].charAt(0) + aWords[1].charAt(0)).toUpperCase();
        }
        return sClean.substring(0, 2).toUpperCase();
    }

    return {
        calculateDaysRemaining: calculateDaysRemaining,
        formatCurrency: formatCurrency,
        formatDecimal: formatDecimal,
        formatDate: formatDate,
        formatDateTime: formatDateTime,
        formatPriorityText: formatPriorityText,
        formatPriorityState: formatPriorityState,
        formatCollectionText: formatCollectionText,
        formatCollectionState: formatCollectionState,
        formatDeadlineShort: formatDeadlineShort,
        formatDeadlineBannerText: formatDeadlineBannerText,
        formatDeadlineState: formatDeadlineState,
        formatDeadlineIcon: formatDeadlineIcon,
        formatAnalysisStatusText: formatAnalysisStatusText,
        formatAnalysisStatusState: formatAnalysisStatusState,
        formatAnalysisStatusIcon: formatAnalysisStatusIcon,
        formatDocIcon: formatDocIcon,
        formatDocStatusText: formatDocStatusText,
        formatDocStatusState: formatDocStatusState,
        formatDocStatusIcon: formatDocStatusIcon,
        formatRepresentative: formatRepresentative,
        formatPipelineStepState: formatPipelineStepState,
        formatPipelineStepLabel: formatPipelineStepLabel,
        formatInitials: formatInitials
    };
});
