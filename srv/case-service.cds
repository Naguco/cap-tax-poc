using agente from '../db/schema';

service CaseService @(path: '/case-service') @(requires: 'any') {

  entity Cases           as projection on agente.Cases;
  entity CaseDocuments   as projection on agente.CaseDocuments;
  entity AnalysisHistory as projection on agente.AnalysisHistory;

  action analyzeCase(caseId : String) returns {
    status      : String;
    plazo       : String;
    summary     : String;
    missing     : array of String;
    analysisId  : UUID;
  };
}
