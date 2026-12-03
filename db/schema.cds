namespace agente;

entity Cases {
  key caseId              : String(10);
  nif                     : String(20);
  taxpayerName            : String(100);
  address                 : String(250);
  taxDomicile             : String(250);
  caseType                : String(4);
  caseTypeName            : String(60);
  filingDate              : Date;
  deadlineDate            : Date;
  taxConcept              : String(30);
  taxPeriod               : String(30);
  disputedAmount          : Decimal(15,2);
  assessmentAmount        : Decimal(15,2);
  penaltyAmount           : Decimal(15,2);
  status                  : String(30);
  assignedInspector       : String(100);
  priority                : String(10);
  collectionStatus        : String(10);
  legalBasis              : String(100);
  authorizedRepresentative : String(100);
  reason                  : String(500);
  previousResolutions     : LargeString;
}

entity CaseDocuments {
  key docId      : UUID;
  caseId         : String(10);
  docType        : String(50);
  fileName       : String(200);
  present        : Boolean;
  requiredField  : Boolean;
}

entity AnalysisHistory {
  key analysisId        : UUID;
  caseId                : String(10);
  analysisDate          : Timestamp;
  status                : String(20);
  summary               : LargeString;
  documentsProcessed    : Integer;
  missingDocuments      : LargeString;
  taxpayerName          : String(100);
}
