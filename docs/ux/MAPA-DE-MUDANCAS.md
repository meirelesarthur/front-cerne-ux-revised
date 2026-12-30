# Mapa de mudanças desde o baseline (gerado)

> **Gerado por `scripts/ux-docs/gen-change-map.mjs`** — não edite à mão; rode o script.
> Baseline: tag `ux-baseline` (`a61fdffc20`) · HEAD: `f7b283e` · 1886 arquivos alterados.
> Para ver qualquer mudança: `git diff ux-baseline HEAD -- <arquivo>`. Guia de aplicação: [PORTING.md](PORTING.md).

## 1. Diff por área
| Área | Novos | Alterados | Removidos |
|---|---:|---:|---:|
| `src/pages/CadastrosBase` | 100 | 175 | 1 |
| `src/pages/Operacional` | 20 | 215 | 1 |
| `src/pages/Administrativo` | 98 | 102 | 1 |
| `src/pages/BaseRegistrations` | 60 | 137 | 0 |
| `src/constants` | 98 | 77 | 0 |
| `src/components/ui` | 97 | 3 | 0 |
| `src/pages/Fiscal` | 50 | 37 | 0 |
| `src/utils` | 76 | 2 | 0 |
| `src/mocks` | 74 | 0 | 0 |
| `src/@types` | 34 | 32 | 0 |
| `docs/ux` | 61 | 0 | 0 |
| `src/pages/Onboarding` | 45 | 0 | 0 |
| `src/pages/Financeiro` | 7 | 27 | 0 |
| `src/pages/Planos` | 28 | 3 | 0 |
| `src/services` | 13 | 10 | 0 |
| `src/components/(raiz)` | 2 | 14 | 0 |
| `src/pages/Public` | 9 | 7 | 0 |
| `src/config` | 11 | 3 | 0 |
| `scripts/dev-db` | 13 | 0 | 0 |
| `src/pages/Frota` | 0 | 12 | 0 |
| `src/components/Form` | 0 | 11 | 0 |
| `src/pages/Configuracoes` | 4 | 6 | 0 |
| `src/styles` | 1 | 8 | 0 |
| `public/icons` | 8 | 0 | 0 |
| `src/pages/Invoices` | 3 | 5 | 0 |
| `src/components/GuidedTour` | 7 | 0 | 0 |
| `src/components/Suprimentos` | 1 | 5 | 0 |
| `src/hooks` | 3 | 3 | 0 |
| `src/pages/Integracoes` | 0 | 5 | 0 |
| `scripts/ux-docs` | 4 | 0 | 0 |
| `src/pages/Incomes` | 1 | 3 | 0 |
| `src/validations` | 0 | 4 | 0 |
| `src/components/HeaderSearch` | 2 | 1 | 0 |
| `src/components/Layout` | 0 | 3 | 0 |
| `src/contexts` | 0 | 3 | 0 |
| `src/design` | 3 | 0 | 0 |
| `scripts/dev-mocks` | 2 | 0 | 0 |
| `src/components/GridSettings` | 0 | 2 | 0 |
| `src/components/Header` | 0 | 2 | 0 |
| `src/pages/Errors` | 2 | 0 | 0 |
| `src/pages/GroupHub` | 2 | 0 | 0 |
| `src/pages/Login` | 1 | 1 | 0 |
| `.env.example` | 0 | 1 | 0 |
| `.env.production` | 1 | 0 | 0 |
| `.gitignore` | 0 | 1 | 0 |
| `CLAUDE.md` | 1 | 0 | 0 |
| `chakra.config.ts` | 0 | 1 | 0 |
| `index.html` | 0 | 1 | 0 |
| `package.json` | 0 | 1 | 0 |
| `public/favicon.svg` | 1 | 0 | 0 |
| `public/site.webmanifest` | 0 | 1 | 0 |
| `src/assets` | 1 | 0 | 0 |
| `src/components/Branding` | 0 | 1 | 0 |
| `src/components/FormSection` | 0 | 1 | 0 |
| `src/components/ModalAction` | 0 | 1 | 0 |
| `src/components/MovementAllocationEditor` | 0 | 1 | 0 |
| `src/components/NotFound` | 0 | 1 | 0 |
| `src/components/NotificationPanel` | 0 | 1 | 0 |
| `src/components/RichTextEditor` | 0 | 1 | 0 |
| `src/layouts` | 0 | 1 | 0 |
| `src/lib` | 1 | 0 | 0 |
| `src/pages/Dashboards` | 0 | 1 | 0 |
| `src/pages/Home` | 0 | 1 | 0 |
| `src/router` | 0 | 1 | 0 |
| `src/test` | 1 | 0 | 0 |
| `wrangler.jsonc` | 1 | 0 | 0 |
| `yarn.lock` | 0 | 1 | 0 |

### Arquivos novos em `src/`
- `src/@types/language/action-words.ts`
- `src/@types/language/module-chart-of-accounts/index.ts`
- `src/@types/language/module-fiscal-issuers/index.ts`
- `src/@types/language/module-fiscal-kit/index.ts`
- `src/@types/language/module-fiscal-operations/index.ts`
- `src/@types/language/module-fiscal-return/index.ts`
- `src/@types/language/module-fiscal-setup/index.ts`
- `src/@types/language/module-future-delivery/index.ts`
- `src/@types/language/module-goods-origins/index.d.ts`
- `src/@types/language/module-governance/index.ts`
- `src/@types/language/module-identidade-visual/index.ts`
- `src/@types/language/module-management-structure/index.ts`
- `src/@types/language/module-nfe-emission/index.ts`
- `src/@types/language/module-note-messages/index.ts`
- `src/@types/language/module-operation-fiscal-detail/index.ts`
- `src/@types/language/module-operation-fiscal-list/index.ts`
- `src/@types/language/module-operation-fiscal/index.ts`
- `src/@types/language/module-payables/index.ts`
- `src/@types/language/module-product-fiscal/index.ts`
- `src/@types/language/module-product-record/index.ts`
- `src/@types/language/module-received-documents/index.ts`
- `src/@types/language/module-service-types/index.ts`
- `src/@types/language/module-subscription/index.ts`
- `src/@types/language/module-supplier-record/index.ts`
- `src/@types/language/module-tax-exceptions/index.ts`
- `src/@types/language/module-tax-reform/index.d.ts`
- `src/@types/v2/GoodsOrigins/index.d.ts`
- `src/@types/v2/Operations/operation-options.d.ts`
- `src/@types/v2/PlanUsage/index.d.ts`
- `src/@types/v2/ServiceTypes/index.d.ts`
- `src/@types/v2/Services/index.d.ts`
- `src/@types/v2/Signup/index.d.ts`
- `src/@types/v2/Subscription/index.d.ts`
- `src/@types/v2/TaxReform/index.d.ts`
- `src/assets/error-cow.png`
- `src/components/ButtonIconMode.tsx`
- `src/components/EmbeddedList.tsx`
- `src/components/GuidedTour/GuidedTourContext.tsx`
- `src/components/GuidedTour/TourHelper.tsx`
- `src/components/GuidedTour/flows.ts`
- `src/components/GuidedTour/guided-tour.css`
- `src/components/GuidedTour/index.ts`
- `src/components/GuidedTour/storage.ts`
- `src/components/GuidedTour/types.ts`
- `src/components/HeaderSearch/menuSearch.test.ts`
- `src/components/HeaderSearch/menuSearch.ts`
- `src/components/Suprimentos/RequestTypeBadge.tsx`
- `src/components/ui/ActionFooter.tsx`
- `src/components/ui/AdvancedSection.tsx`
- `src/components/ui/Badge.tsx`
- `src/components/ui/BandSlider.tsx`
- `src/components/ui/BlockNotice.tsx`
- `src/components/ui/BreadcrumbTrail.tsx`
- `src/components/ui/BulkActionBar.tsx`
- `src/components/ui/ChangeHistory.tsx`
- `src/components/ui/ChangeSaveDialog.tsx`
- `src/components/ui/CheckOptionRow.tsx`
- `src/components/ui/ChoiceCardGroup.tsx`
- `src/components/ui/ColorSwatchPicker.tsx`
- `src/components/ui/CompletenessIndicator.tsx`
- `src/components/ui/ConfidenceMeter.tsx`
- `src/components/ui/CostApportionment.tsx`
- `src/components/ui/DashedActionButton.tsx`
- `src/components/ui/EffectiveDateField.tsx`
- `src/components/ui/EntryTable.tsx`
- `src/components/ui/EnvironmentBanner.tsx`
- `src/components/ui/ErrorStatusPage.tsx`
- `src/components/ui/EventTimeline.tsx`
- `src/components/ui/FieldNote.tsx`
- `src/components/ui/FiscalCodeSelect.tsx`
- `src/components/ui/FormSurface.tsx`
- `src/components/ui/GiaTierCard.tsx`
- `src/components/ui/GlossaryLink.tsx`
- `src/components/ui/GuidedEmptyState.tsx`
- `src/components/ui/HintIcon.tsx`
- `src/components/ui/HubPage.tsx`
- `src/components/ui/Icon.tsx`
- `src/components/ui/ImageEditorDialog.tsx`
- `src/components/ui/ImpactPanel.tsx`
- `src/components/ui/IntentSelect.test.tsx`
- `src/components/ui/IntentSelect.tsx`
- `src/components/ui/ItemBalance.tsx`
- `src/components/ui/ItemConference.tsx`
- `src/components/ui/LastChange.test.tsx`
- `src/components/ui/LastChange.tsx`
- `src/components/ui/ListToolbar.tsx`
- `src/components/ui/LocationField.tsx`
- `src/components/ui/LogoUploadField.tsx`
- `src/components/ui/MatchCandidateCard.tsx`
- `src/components/ui/ModuleLinkCard.tsx`
- `src/components/ui/ModuleLinkGrid.tsx`
- `src/components/ui/PageHeader.tsx`
- `src/components/ui/PasswordChecklist.tsx`
- `src/components/ui/PaymentSuccessOverlay.tsx`
- `src/components/ui/PendencyList.tsx`
- `src/components/ui/PlanCompareStrip.tsx`
- `src/components/ui/PlanOptionCard.tsx`
- `src/components/ui/PlanTierCard.tsx`
- `src/components/ui/PlannedValueField.tsx`
- `src/components/ui/PreValidationPanel.tsx`
- `src/components/ui/ProgressRing.tsx`
- `src/components/ui/ProportionalConfirmDialog.tsx`
- `src/components/ui/QuantityField.tsx`
- `src/components/ui/QuantityStepper.tsx`
- `src/components/ui/QueueTabs.tsx`
- `src/components/ui/RadioCardGroup.tsx`
- `src/components/ui/ReconciliationDetailPanel.tsx`
- `src/components/ui/ReconciliationRow.tsx`
- `src/components/ui/ReconciliationSummary.tsx`
- `src/components/ui/ReconciliationWorkspace.tsx`
- `src/components/ui/RecordHeader.test.tsx`
- `src/components/ui/RecordHeader.tsx`
- `src/components/ui/RecordTabList.tsx`
- `src/components/ui/RemainingBalance.tsx`
- `src/components/ui/RepeaterList.tsx`
- `src/components/ui/SegmentedControl.tsx`
- `src/components/ui/SelectionList.tsx`
- `src/components/ui/SettingsPanel.tsx`
- `src/components/ui/SetupChecklist.test.tsx`
- `src/components/ui/SetupChecklist.tsx`
- `src/components/ui/SidePanel.tsx`
- `src/components/ui/SimpleTable.tsx`
- `src/components/ui/StatusTag.tsx`
- `src/components/ui/StepBody.tsx`
- `src/components/ui/StepFooter.tsx`
- `src/components/ui/StepHeader.tsx`
- `src/components/ui/StepIndicator.test.tsx`
- `src/components/ui/StepIndicator.tsx`
- `src/components/ui/StepTrack.tsx`
- `src/components/ui/SummaryPanel.tsx`
- `src/components/ui/ToggleCard.tsx`
- `src/components/ui/ToggleRow.tsx`
- `src/components/ui/TotalsSummary.tsx`
- `src/components/ui/UpgradeHint.tsx`
- `src/components/ui/ValueOrigin.tsx`
- `src/components/ui/ViewSelect.tsx`
- `src/components/ui/actionFooter.test.tsx`
- `src/components/ui/costApportionmentPieces.test.tsx`
- `src/components/ui/fiscalKit.test.ts`
- `src/components/ui/fiscalKit.ts`
- `src/components/ui/fiscalKitPieces.test.tsx`
- `src/components/ui/fitColumns.test.ts`
- `src/components/ui/fitColumns.ts`
- `src/components/ui/listControl.ts`
- `src/config/demoMode.ts`
- `src/config/v2/brandPartners.test.ts`
- `src/config/v2/brandPartners.ts`
- `src/config/v2/brandTheme.ts`
- `src/config/v2/fiscalPrototype.ts`
- `src/config/v2/groupHub.test.ts`
- `src/config/v2/menuLayout.test.ts`
- `src/config/v2/menuLayout.ts`
- `src/config/v2/purchaseOrderPrototype.ts`
- `src/config/v2/purchaseOrdersFeature.ts`
- `src/config/v2/serviceOrdersFeature.ts`
- `src/constants/fieldLimits.generated.ts`
- `src/constants/languages/languageEnUs/languageActionWords.ts`
- `src/constants/languages/languageEnUs/languageChartOfAccounts.ts`
- `src/constants/languages/languageEnUs/languageFiscalIssuers.ts`
- `src/constants/languages/languageEnUs/languageFiscalKit.ts`
- `src/constants/languages/languageEnUs/languageFiscalOperations.ts`
- `src/constants/languages/languageEnUs/languageFiscalReturn.ts`
- `src/constants/languages/languageEnUs/languageFiscalSetup.ts`
- `src/constants/languages/languageEnUs/languageFutureDelivery.ts`
- `src/constants/languages/languageEnUs/languageGoodsOrigins.ts`
- `src/constants/languages/languageEnUs/languageGovernance.ts`
- `src/constants/languages/languageEnUs/languageIdentidadeVisual.ts`
- `src/constants/languages/languageEnUs/languageManagementStructure.ts`
- `src/constants/languages/languageEnUs/languageNfeEmission.ts`
- `src/constants/languages/languageEnUs/languageNoteMessages.ts`
- `src/constants/languages/languageEnUs/languageOperationFiscal.ts`
- `src/constants/languages/languageEnUs/languageOperationFiscalDetail.ts`
- `src/constants/languages/languageEnUs/languageOperationFiscalList.ts`
- `src/constants/languages/languageEnUs/languagePayables.ts`
- `src/constants/languages/languageEnUs/languageProductFiscal.ts`
- `src/constants/languages/languageEnUs/languageProductRecord.ts`
- `src/constants/languages/languageEnUs/languageReceivedDocuments.ts`
- `src/constants/languages/languageEnUs/languageServiceTypes.ts`
- `src/constants/languages/languageEnUs/languageSidebarAliases.ts`
- `src/constants/languages/languageEnUs/languageSidebarDescriptions.ts`
- `src/constants/languages/languageEnUs/languageSubscription.ts`
- `src/constants/languages/languageEnUs/languageSupplierRecord.ts`
- `src/constants/languages/languageEnUs/languageTaxExceptions.ts`
- `src/constants/languages/languageEnUs/languageTaxReform.ts`
- `src/constants/languages/languageEnUs/languageTaxReformChoice.ts`
- `src/constants/languages/languageEnUs/languageTaxReformCredits.ts`
- `src/constants/languages/languageEnUs/languageTaxReformRecipients.ts`
- `src/constants/languages/languageEnUs/languageTaxReformRules.ts`
- `src/constants/languages/languageEsEs/languageActionWords.ts`
- `src/constants/languages/languageEsEs/languageChartOfAccounts.ts`
- `src/constants/languages/languageEsEs/languageFiscalIssuers.ts`
- `src/constants/languages/languageEsEs/languageFiscalKit.ts`
- `src/constants/languages/languageEsEs/languageFiscalOperations.ts`
- `src/constants/languages/languageEsEs/languageFiscalReturn.ts`
- `src/constants/languages/languageEsEs/languageFiscalSetup.ts`
- `src/constants/languages/languageEsEs/languageFutureDelivery.ts`
- `src/constants/languages/languageEsEs/languageGoodsOrigins.ts`
- `src/constants/languages/languageEsEs/languageGovernance.ts`
- `src/constants/languages/languageEsEs/languageIdentidadeVisual.ts`
- `src/constants/languages/languageEsEs/languageManagementStructure.ts`
- `src/constants/languages/languageEsEs/languageNfeEmission.ts`
- `src/constants/languages/languageEsEs/languageNoteMessages.ts`
- `src/constants/languages/languageEsEs/languageOperationFiscal.ts`
- `src/constants/languages/languageEsEs/languageOperationFiscalDetail.ts`
- `src/constants/languages/languageEsEs/languageOperationFiscalList.ts`
- `src/constants/languages/languageEsEs/languagePayables.ts`
- `src/constants/languages/languageEsEs/languageProductFiscal.ts`
- `src/constants/languages/languageEsEs/languageProductRecord.ts`
- `src/constants/languages/languageEsEs/languageReceivedDocuments.ts`
- `src/constants/languages/languageEsEs/languageServiceTypes.ts`
- `src/constants/languages/languageEsEs/languageSidebarAliases.ts`
- `src/constants/languages/languageEsEs/languageSidebarDescriptions.ts`
- `src/constants/languages/languageEsEs/languageSubscription.ts`
- `src/constants/languages/languageEsEs/languageSupplierRecord.ts`
- `src/constants/languages/languageEsEs/languageTaxExceptions.ts`
- `src/constants/languages/languageEsEs/languageTaxReform.ts`
- `src/constants/languages/languageEsEs/languageTaxReformChoice.ts`
- `src/constants/languages/languageEsEs/languageTaxReformCredits.ts`
- `src/constants/languages/languageEsEs/languageTaxReformRecipients.ts`
- `src/constants/languages/languageEsEs/languageTaxReformRules.ts`
- `src/constants/languages/languagePtBr/languageActionWords.ts`
- `src/constants/languages/languagePtBr/languageChartOfAccounts.ts`
- `src/constants/languages/languagePtBr/languageFiscalIssuers.ts`
- `src/constants/languages/languagePtBr/languageFiscalKit.ts`
- `src/constants/languages/languagePtBr/languageFiscalOperations.ts`
- `src/constants/languages/languagePtBr/languageFiscalReturn.ts`
- `src/constants/languages/languagePtBr/languageFiscalSetup.ts`
- `src/constants/languages/languagePtBr/languageFutureDelivery.ts`
- `src/constants/languages/languagePtBr/languageGoodsOrigins.ts`
- `src/constants/languages/languagePtBr/languageGovernance.ts`
- `src/constants/languages/languagePtBr/languageIdentidadeVisual.ts`
- `src/constants/languages/languagePtBr/languageManagementStructure.ts`
- `src/constants/languages/languagePtBr/languageNfeEmission.ts`
- `src/constants/languages/languagePtBr/languageNoteMessages.ts`
- `src/constants/languages/languagePtBr/languageOperationFiscal.ts`
- `src/constants/languages/languagePtBr/languageOperationFiscalDetail.ts`
- `src/constants/languages/languagePtBr/languageOperationFiscalList.ts`
- `src/constants/languages/languagePtBr/languagePayables.ts`
- `src/constants/languages/languagePtBr/languageProductFiscal.ts`
- `src/constants/languages/languagePtBr/languageProductRecord.ts`
- `src/constants/languages/languagePtBr/languageReceivedDocuments.ts`
- `src/constants/languages/languagePtBr/languageServiceTypes.ts`
- `src/constants/languages/languagePtBr/languageSidebarAliases.ts`
- `src/constants/languages/languagePtBr/languageSidebarDescriptions.ts`
- `src/constants/languages/languagePtBr/languageSubscription.ts`
- `src/constants/languages/languagePtBr/languageSupplierRecord.ts`
- `src/constants/languages/languagePtBr/languageTaxExceptions.ts`
- `src/constants/languages/languagePtBr/languageTaxReform.ts`
- `src/constants/languages/languagePtBr/languageTaxReformChoice.ts`
- `src/constants/languages/languagePtBr/languageTaxReformCredits.ts`
- `src/constants/languages/languagePtBr/languageTaxReformRecipients.ts`
- `src/constants/languages/languagePtBr/languageTaxReformRules.ts`
- `src/constants/subscription/subscription-query-keys.ts`
- `src/design/actionIcons.ts`
- `src/design/actionLabels.ts`
- `src/design/icons.ts`
- `src/hooks/useBrandLogo.ts`
- `src/hooks/useListSearch.ts`
- `src/hooks/useMySubscription.ts`
- `src/lib/stripe.ts`
- `src/mocks/dev-api/data/reference/banks.json`
- `src/mocks/dev-api/data/reference/breeds.json`
- `src/mocks/dev-api/data/reference/cities.json`
- `src/mocks/dev-api/data/reference/countries.json`
- `src/mocks/dev-api/data/reference/states.json`
- `src/mocks/dev-api/generated/schemas.json`
- `src/mocks/dev-api/handlers/appropriationsDemo.test.ts`
- `src/mocks/dev-api/handlers/appropriationsDemo.ts`
- `src/mocks/dev-api/handlers/budgetsDemo.test.ts`
- `src/mocks/dev-api/handlers/budgetsDemo.ts`
- `src/mocks/dev-api/handlers/changeLogDemo.lastChange.test.ts`
- `src/mocks/dev-api/handlers/changeLogDemo.test.ts`
- `src/mocks/dev-api/handlers/changeLogDemo.ts`
- `src/mocks/dev-api/handlers/chartOfAccountsCatalogData.ts`
- `src/mocks/dev-api/handlers/chartOfAccountsDemo.test.ts`
- `src/mocks/dev-api/handlers/chartOfAccountsDemo.ts`
- `src/mocks/dev-api/handlers/chartOfAccountsImportSample.csv`
- `src/mocks/dev-api/handlers/demoTenant.ts`
- `src/mocks/dev-api/handlers/farms.ts`
- `src/mocks/dev-api/handlers/fiscalCatalogsDemo.ts`
- `src/mocks/dev-api/handlers/fiscalOperationsDemo.ts`
- `src/mocks/dev-api/handlers/fiscalSetupDemo.test.ts`
- `src/mocks/dev-api/handlers/fiscalSetupDemo.ts`
- `src/mocks/dev-api/handlers/futureDeliveryDemo.test.ts`
- `src/mocks/dev-api/handlers/futureDeliveryDemo.ts`
- `src/mocks/dev-api/handlers/goodsOriginsDemo.ts`
- `src/mocks/dev-api/handlers/issuersDemo.test.ts`
- `src/mocks/dev-api/handlers/issuersDemo.ts`
- `src/mocks/dev-api/handlers/managementStructureDemo.test.ts`
- `src/mocks/dev-api/handlers/managementStructureDemo.ts`
- `src/mocks/dev-api/handlers/nfeDemo.taxes.test.ts`
- `src/mocks/dev-api/handlers/nfeDemo.test.ts`
- `src/mocks/dev-api/handlers/nfeDemo.ts`
- `src/mocks/dev-api/handlers/noteMessagesDemo.test.ts`
- `src/mocks/dev-api/handlers/noteMessagesDemo.ts`
- `src/mocks/dev-api/handlers/notificationsDemo.test.ts`
- `src/mocks/dev-api/handlers/notificationsDemo.ts`
- `src/mocks/dev-api/handlers/operationFiscalDemo.test.ts`
- `src/mocks/dev-api/handlers/operationFiscalDemo.ts`
- `src/mocks/dev-api/handlers/operationPackageData.ts`
- `src/mocks/dev-api/handlers/operationTypesDemo.test.ts`
- `src/mocks/dev-api/handlers/payablesDemo.test.ts`
- `src/mocks/dev-api/handlers/payablesDemo.ts`
- `src/mocks/dev-api/handlers/productCatalogDemoData.ts`
- `src/mocks/dev-api/handlers/productCatalogDemoTabs.test.ts`
- `src/mocks/dev-api/handlers/productFiscalDemo.test.ts`
- `src/mocks/dev-api/handlers/productFiscalDemo.ts`
- `src/mocks/dev-api/handlers/productGroupsDemo.test.ts`
- `src/mocks/dev-api/handlers/productGroupsDemo.ts`
- `src/mocks/dev-api/handlers/productGroupsDemoStore.ts`
- `src/mocks/dev-api/handlers/purchaseOrdersDemo.ts`
- `src/mocks/dev-api/handlers/purchaseParametersDemo.test.ts`
- `src/mocks/dev-api/handlers/purchaseParametersDemo.ts`
- `src/mocks/dev-api/handlers/receivedDocumentsDemo.test.ts`
- `src/mocks/dev-api/handlers/receivedDocumentsDemo.ts`
- `src/mocks/dev-api/handlers/reference.ts`
- `src/mocks/dev-api/handlers/requisitionsDemo.test.ts`
- `src/mocks/dev-api/handlers/requisitionsDemo.ts`
- `src/mocks/dev-api/handlers/returnsDemo.test.ts`
- `src/mocks/dev-api/handlers/returnsDemo.ts`
- `src/mocks/dev-api/handlers/rolesDemo.test.ts`
- `src/mocks/dev-api/handlers/rolesDemo.ts`
- `src/mocks/dev-api/handlers/serviceTypesDemo.ts`
- `src/mocks/dev-api/handlers/signupDemo.ts`
- `src/mocks/dev-api/handlers/suppliersDemo.test.ts`
- `src/mocks/dev-api/handlers/suppliersDemo.ts`
- `src/mocks/dev-api/handlers/suppliersDemoStore.ts`
- `src/mocks/dev-api/handlers/taxExceptionsDemo.test.ts`
- `src/mocks/dev-api/handlers/taxExceptionsDemo.ts`
- `src/mocks/dev-api/handlers/taxReformDemo.test.ts`
- `src/mocks/dev-api/handlers/taxReformDemo.ts`
- `src/mocks/dev-api/index.ts`
- `src/mocks/dev-api/synthetic.test.ts`
- `src/mocks/dev-api/synthetic.ts`
- `src/pages/Administrativo/Adiantamento/prototype/AdvanceKitApportionment.tsx`
- `src/pages/Administrativo/Cotacoes/prototype/FinishQuotationDialog.tsx`
- `src/pages/Administrativo/Cotacoes/prototype/QuotationApprovalPanel.tsx`
- `src/pages/Administrativo/Cotacoes/prototype/QuotationAwardedSection.test.tsx`
- `src/pages/Administrativo/Cotacoes/prototype/QuotationEntityDetail.tsx`
- `src/pages/Administrativo/Cotacoes/prototype/QuotationEntityList.tsx`
- `src/pages/Administrativo/Cotacoes/prototype/QuotationNewForm.tsx`
- `src/pages/Administrativo/Cotacoes/prototype/QuotationProposalsOverview.test.tsx`
- `src/pages/Administrativo/Cotacoes/prototype/QuotationProposalsOverview.tsx`
- `src/pages/Administrativo/Cotacoes/prototype/quotationAward.test.ts`
- `src/pages/Administrativo/Cotacoes/prototype/quotationAward.ts`
- `src/pages/Administrativo/Cotacoes/prototype/quotationEntity.ts`
- `src/pages/Administrativo/Cotacoes/prototype/quotationEntityRules.test.ts`
- `src/pages/Administrativo/Cotacoes/prototype/quotationEntityRules.ts`
- `src/pages/Administrativo/HistoricoAlteracoes/prototype/ChangeHistoryPage.tsx`
- `src/pages/Administrativo/HistoricoAlteracoes/prototype/changeFieldLabels.ts`
- `src/pages/Administrativo/OrdensCompra/PurchaseOrderFlowSettings.tsx`
- `src/pages/Administrativo/OrdensCompra/index.tsx`
- `src/pages/Administrativo/OrdensCompra/parametrizacoes/ApprovalRoundPanel.tsx`
- `src/pages/Administrativo/OrdensCompra/parametrizacoes/ApprovalRuleLevels.tsx`
- `src/pages/Administrativo/OrdensCompra/parametrizacoes/ApprovalSimulatorButton.tsx`
- `src/pages/Administrativo/OrdensCompra/parametrizacoes/ApprovalSimulatorSection.tsx`
- `src/pages/Administrativo/OrdensCompra/parametrizacoes/ApprovalTiersSettings.tsx`
- `src/pages/Administrativo/OrdensCompra/parametrizacoes/ApproverForm.tsx`
- `src/pages/Administrativo/OrdensCompra/parametrizacoes/ApproversList.tsx`
- `src/pages/Administrativo/OrdensCompra/parametrizacoes/ParameterVersioning.tsx`
- `src/pages/Administrativo/OrdensCompra/parametrizacoes/QuoteBandsSettings.tsx`
- `src/pages/Administrativo/OrdensCompra/parametrizacoes/approvalTierLevels.test.ts`
- `src/pages/Administrativo/OrdensCompra/parametrizacoes/approvalTierLevels.ts`
- `src/pages/Administrativo/OrdensCompra/parametrizacoes/approvers.test.ts`
- `src/pages/Administrativo/OrdensCompra/parametrizacoes/approvers.ts`
- `src/pages/Administrativo/OrdensCompra/parametrizacoes/purchaseParameters.test.ts`
- `src/pages/Administrativo/OrdensCompra/parametrizacoes/purchaseParameters.ts`
- `src/pages/Administrativo/OrdensCompra/parametrizacoes/purchaseParametersService.ts`
- `src/pages/Administrativo/OrdensCompra/prototype/CostApportionmentPanel.tsx`
- `src/pages/Administrativo/OrdensCompra/prototype/GenerateFinancialDialog.tsx`
- `src/pages/Administrativo/OrdensCompra/prototype/LinkInvoiceDialog.tsx`
- `src/pages/Administrativo/OrdensCompra/prototype/OperationProductField.tsx`
- `src/pages/Administrativo/OrdensCompra/prototype/PhysicalConferenceDialog.tsx`
- `src/pages/Administrativo/OrdensCompra/prototype/PurchaseOrderEntityDetail.tsx`
- `src/pages/Administrativo/OrdensCompra/prototype/PurchaseOrderEntityList.tsx`
- `src/pages/Administrativo/OrdensCompra/prototype/PurchaseOrderStandaloneForm.tsx`
- `src/pages/Administrativo/OrdensCompra/prototype/StandaloneInstallmentsTable.tsx`
- `src/pages/Administrativo/OrdensCompra/prototype/costApportionment.test.ts`
- `src/pages/Administrativo/OrdensCompra/prototype/costApportionment.ts`
- `src/pages/Administrativo/OrdensCompra/prototype/costApportionmentService.ts`
- `src/pages/Administrativo/OrdensCompra/prototype/lineOperation.test.ts`
- `src/pages/Administrativo/OrdensCompra/prototype/lineOperation.ts`
- `src/pages/Administrativo/OrdensCompra/prototype/purchaseOrderEntity.test.ts`
- `src/pages/Administrativo/OrdensCompra/prototype/purchaseOrderEntity.ts`
- `src/pages/Administrativo/OrdensCompra/prototype/purchaseOrderLines.test.ts`
- `src/pages/Administrativo/OrdensCompra/prototype/purchaseOrderLines.ts`
- `src/pages/Administrativo/OrdensCompra/prototype/purchaseOrderReceiving.test.ts`
- `src/pages/Administrativo/OrdensCompra/prototype/purchaseOrderReceiving.ts`
- `src/pages/Administrativo/OrdensCompra/prototype/purchaseStage.test.ts`
- `src/pages/Administrativo/OrdensCompra/prototype/purchaseStage.ts`
- `src/pages/Administrativo/OrdensCompra/prototype/standaloneOrder.test.ts`
- `src/pages/Administrativo/OrdensCompra/prototype/standaloneOrder.ts`
- `src/pages/Administrativo/OrdensCompra/purchaseOrderViews.test.ts`
- `src/pages/Administrativo/OrdensCompra/purchaseOrderViews.ts`
- `src/pages/Administrativo/OrdensCompra/usePurchaseOrderViewCounts.ts`
- `src/pages/Administrativo/Requisition/prototype/requisitionPrototypeService.ts`
- `src/pages/Administrativo/Solicitacao/RequestTabParts.tsx`
- `src/pages/Administrativo/Solicitacao/initialRequestType.test.ts`
- `src/pages/Administrativo/Solicitacao/initialRequestType.ts`
- `src/pages/Administrativo/Solicitacao/prototype/AcceptAndQuoteDialog.tsx`
- `src/pages/Administrativo/Solicitacao/prototype/AcceptBySupplierPanel.tsx`
- `src/pages/Administrativo/Solicitacao/prototype/AddQuotationProviderDialog.tsx`
- `src/pages/Administrativo/Solicitacao/prototype/DuplicateOrderDialog.tsx`
- `src/pages/Administrativo/Solicitacao/prototype/PrototypeApprovalsTable.tsx`
- `src/pages/Administrativo/Solicitacao/prototype/PrototypeFinancePanels.tsx`
- `src/pages/Administrativo/Solicitacao/prototype/PrototypeItemsTable.tsx`
- `src/pages/Administrativo/Solicitacao/prototype/PrototypeOrderActions.tsx`
- `src/pages/Administrativo/Solicitacao/prototype/PurchaseOrderProcessBar.tsx`
- `src/pages/Administrativo/Solicitacao/prototype/QuotationMapDialog.tsx`
- `src/pages/Administrativo/Solicitacao/prototype/QuotationSendDialog.tsx`
- `src/pages/Administrativo/Solicitacao/prototype/StageNotice.tsx`
- `src/pages/Administrativo/Solicitacao/prototype/autoApprovalWindow.test.ts`
- `src/pages/Administrativo/Solicitacao/prototype/autoApprovalWindow.ts`
- `src/pages/Administrativo/Solicitacao/prototype/duplicateOrder.test.ts`
- `src/pages/Administrativo/Solicitacao/prototype/duplicateOrder.ts`
- `src/pages/Administrativo/Solicitacao/prototype/generateOrders.test.ts`
- `src/pages/Administrativo/Solicitacao/prototype/generateOrders.ts`
- `src/pages/Administrativo/Solicitacao/prototype/prototypeActions.ts`
- `src/pages/Administrativo/Solicitacao/prototype/prototypeFields.test.ts`
- `src/pages/Administrativo/Solicitacao/prototype/prototypeFields.ts`
- `src/pages/Administrativo/Solicitacao/prototype/purchaseOrderSteps.test.ts`
- `src/pages/Administrativo/Solicitacao/prototype/purchaseOrderSteps.ts`
- `src/pages/Administrativo/Solicitacao/prototype/quotationMap.test.ts`
- `src/pages/Administrativo/Solicitacao/prototype/quotationMap.ts`
- `src/pages/Administrativo/Solicitacao/prototype/quotationSendContacts.test.ts`
- `src/pages/Administrativo/Solicitacao/prototype/quotationSendContacts.ts`
- `src/pages/Administrativo/Solicitacao/prototype/quotationSendService.ts`
- `src/pages/Administrativo/Solicitacao/prototype/requestItemKind.test.ts`
- `src/pages/Administrativo/Solicitacao/prototype/requestItemKind.ts`
- `src/pages/Administrativo/Solicitacao/prototype/useOperationFilterOptions.ts`
- `src/pages/Administrativo/Solicitacao/quotationRanking.test.ts`
- `src/pages/Administrativo/Solicitacao/quotationRanking.ts`
- `src/pages/BaseRegistrations/AdditionalInfo/prototype/NoteMessageDetail.tsx`
- `src/pages/BaseRegistrations/AdditionalInfo/prototype/NoteMessageEditFields.tsx`
- `src/pages/BaseRegistrations/AdditionalInfo/prototype/NoteMessagePreviewPanel.tsx`
- `src/pages/BaseRegistrations/AdditionalInfo/prototype/NoteMessageTemplatesDialog.tsx`
- `src/pages/BaseRegistrations/AdditionalInfo/prototype/NoteMessagesList.tsx`
- `src/pages/BaseRegistrations/AdditionalInfo/prototype/noteMessageFormCheck.ts`
- `src/pages/BaseRegistrations/AdditionalInfo/prototype/noteMessageView.tsx`
- `src/pages/BaseRegistrations/GoodsOrigins/goodsOriginErrors.ts`
- `src/pages/BaseRegistrations/GoodsOrigins/index.tsx`
- `src/pages/BaseRegistrations/ServiceExpenses/serviceExpenseRoutes.ts`
- `src/pages/BaseRegistrations/TaxReform/choice/OperationRulesBlock.tsx`
- `src/pages/BaseRegistrations/TaxReform/choice/PairPicker.tsx`
- `src/pages/BaseRegistrations/TaxReform/choice/choiceConfigs.test.ts`
- `src/pages/BaseRegistrations/TaxReform/choice/choiceConfigs.ts`
- `src/pages/BaseRegistrations/TaxReform/choice/index.tsx`
- `src/pages/BaseRegistrations/TaxReform/choice/useTaxReformChoice.ts`
- `src/pages/BaseRegistrations/TaxReform/classes/ClassLinkedCsts.tsx`
- `src/pages/BaseRegistrations/TaxReform/classes/classesConfig.ts`
- `src/pages/BaseRegistrations/TaxReform/classes/index.tsx`
- `src/pages/BaseRegistrations/TaxReform/credits/creditsConfig.test.ts`
- `src/pages/BaseRegistrations/TaxReform/credits/creditsConfig.ts`
- `src/pages/BaseRegistrations/TaxReform/credits/index.tsx`
- `src/pages/BaseRegistrations/TaxReform/csts/cstsConfig.ts`
- `src/pages/BaseRegistrations/TaxReform/csts/index.tsx`
- `src/pages/BaseRegistrations/TaxReform/groups/groupsConfig.ts`
- `src/pages/BaseRegistrations/TaxReform/groups/index.tsx`
- `src/pages/BaseRegistrations/TaxReform/rates/index.tsx`
- `src/pages/BaseRegistrations/TaxReform/rates/ratesConfig.ts`
- `src/pages/BaseRegistrations/TaxReform/recipients/index.tsx`
- `src/pages/BaseRegistrations/TaxReform/recipients/recipientsConfig.test.ts`
- `src/pages/BaseRegistrations/TaxReform/recipients/recipientsConfig.ts`
- `src/pages/BaseRegistrations/TaxReform/rules/index.tsx`
- `src/pages/BaseRegistrations/TaxReform/rules/rulesConfig.test.ts`
- `src/pages/BaseRegistrations/TaxReform/rules/rulesConfig.ts`
- `src/pages/BaseRegistrations/TaxReform/shared/MunicipalityPicker.test.tsx`
- `src/pages/BaseRegistrations/TaxReform/shared/MunicipalityPicker.tsx`
- `src/pages/BaseRegistrations/TaxReform/shared/TaxReformDialogs.tsx`
- `src/pages/BaseRegistrations/TaxReform/shared/TaxReformEditExtra.tsx`
- `src/pages/BaseRegistrations/TaxReform/shared/TaxReformListPanel.tsx`
- `src/pages/BaseRegistrations/TaxReform/shared/TaxReformMarks.tsx`
- `src/pages/BaseRegistrations/TaxReform/shared/TaxReformRowDialog.tsx`
- `src/pages/BaseRegistrations/TaxReform/shared/TaxReformScreenFrame.tsx`
- `src/pages/BaseRegistrations/TaxReform/shared/taxReformErrors.test.ts`
- `src/pages/BaseRegistrations/TaxReform/shared/taxReformErrors.ts`
- `src/pages/BaseRegistrations/TaxReform/shared/taxReformFields.test.ts`
- `src/pages/BaseRegistrations/TaxReform/shared/taxReformFields.ts`
- `src/pages/BaseRegistrations/TaxReform/shared/taxReformFormat.ts`
- `src/pages/BaseRegistrations/TaxReform/shared/taxReformMultiselect.test.ts`
- `src/pages/BaseRegistrations/TaxReform/shared/taxReformRoutes.ts`
- `src/pages/BaseRegistrations/TaxReform/shared/taxReformTestUtils.tsx`
- `src/pages/BaseRegistrations/TaxReform/shared/taxReformWarnings.ts`
- `src/pages/BaseRegistrations/TaxReform/shared/useTaxReform.ts`
- `src/pages/BaseRegistrations/TaxReform/shared/useTaxReformContext.ts`
- `src/pages/BaseRegistrations/TaxRules/prototype/TaxExceptionAffected.tsx`
- `src/pages/BaseRegistrations/TaxRules/prototype/TaxExceptionDetail.tsx`
- `src/pages/BaseRegistrations/TaxRules/prototype/TaxExceptionEditFields.tsx`
- `src/pages/BaseRegistrations/TaxRules/prototype/TaxExceptionsList.tsx`
- `src/pages/BaseRegistrations/TaxRules/prototype/taxExceptionForm.test.ts`
- `src/pages/BaseRegistrations/TaxRules/prototype/taxExceptionForm.ts`
- `src/pages/BaseRegistrations/TaxRules/prototype/taxExceptionView.tsx`
- `src/pages/CadastrosBase/Categorias/prototype/CategoriaDetail.tsx`
- `src/pages/CadastrosBase/Categorias/prototype/CategoriasList.tsx`
- `src/pages/CadastrosBase/Categorias/prototype/DefaultSplitTab.tsx`
- `src/pages/CadastrosBase/CentroCusto/prototype/ActivityModelDialog.tsx`
- `src/pages/CadastrosBase/CentroCusto/prototype/CentroCustoDetail.tsx`
- `src/pages/CadastrosBase/CentroCusto/prototype/CentrosCustoList.tsx`
- `src/pages/CadastrosBase/Emissores/prototype/EmissorDetail.tsx`
- `src/pages/CadastrosBase/Emissores/prototype/EmissoresList.tsx`
- `src/pages/CadastrosBase/Emissores/prototype/IssuerActivationPanel.tsx`
- `src/pages/CadastrosBase/Emissores/prototype/IssuerEditFields.tsx`
- `src/pages/CadastrosBase/Emissores/prototype/ParametrizacoesRedirect.tsx`
- `src/pages/CadastrosBase/Emissores/prototype/implantacao/AccountantStep.tsx`
- `src/pages/CadastrosBase/Emissores/prototype/implantacao/ActivitiesStep.tsx`
- `src/pages/CadastrosBase/Emissores/prototype/implantacao/CertificateStep.tsx`
- `src/pages/CadastrosBase/Emissores/prototype/implantacao/FiscalSetupChecklist.test.tsx`
- `src/pages/CadastrosBase/Emissores/prototype/implantacao/FiscalSetupChecklist.tsx`
- `src/pages/CadastrosBase/Emissores/prototype/implantacao/FiscalSetupHomeCard.tsx`
- `src/pages/CadastrosBase/Emissores/prototype/implantacao/FiscalSetupWizard.tsx`
- `src/pages/CadastrosBase/Emissores/prototype/implantacao/IssuerStep.tsx`
- `src/pages/CadastrosBase/Emissores/prototype/implantacao/PackageStep.tsx`
- `src/pages/CadastrosBase/Emissores/prototype/implantacao/ProductionStep.tsx`
- `src/pages/CadastrosBase/Emissores/prototype/implantacao/TestInvoiceStep.tsx`
- `src/pages/CadastrosBase/Emissores/prototype/implantacao/setupShared.ts`
- `src/pages/CadastrosBase/Emissores/prototype/issuerView.tsx`
- `src/pages/CadastrosBase/Fornecedores/prototype/FornecedorFicha.tsx`
- `src/pages/CadastrosBase/Fornecedores/prototype/FornecedoresList.tsx`
- `src/pages/CadastrosBase/Fornecedores/prototype/SupplierRecordSections.tsx`
- `src/pages/CadastrosBase/Fornecedores/prototype/supplierRecordService.ts`
- `src/pages/CadastrosBase/OperacoesFiscais/CreateOrUpdateOperacao.tsx`
- `src/pages/CadastrosBase/OperacoesFiscais/HeaderTable.tsx`
- `src/pages/CadastrosBase/OperacoesFiscais/OperacoesList.tsx`
- `src/pages/CadastrosBase/OperacoesFiscais/OperationTypeFacts.tsx`
- `src/pages/CadastrosBase/OperacoesFiscais/TipoOperacaoFicha.tsx`
- `src/pages/CadastrosBase/OperacoesFiscais/TiposOperacaoList.tsx`
- `src/pages/CadastrosBase/OperacoesFiscais/financialCategories.ts`
- `src/pages/CadastrosBase/OperacoesFiscais/operationFiscalRules.test.ts`
- `src/pages/CadastrosBase/OperacoesFiscais/operationFiscalRules.ts`
- `src/pages/CadastrosBase/OperacoesFiscais/operationRules.test.ts`
- `src/pages/CadastrosBase/OperacoesFiscais/operationRules.ts`
- `src/pages/CadastrosBase/OperacoesFiscais/operationService.ts`
- `src/pages/CadastrosBase/OperacoesFiscais/operationTypesExport.test.ts`
- `src/pages/CadastrosBase/OperacoesFiscais/operationTypesExport.ts`
- `src/pages/CadastrosBase/OperacoesFiscais/productFilterText.test.ts`
- `src/pages/CadastrosBase/OperacoesFiscais/productFilterText.ts`
- `src/pages/CadastrosBase/OperacoesFiscais/prototype/OperacaoDetail.tsx`
- `src/pages/CadastrosBase/OperacoesFiscais/prototype/OperacoesIntentList.test.tsx`
- `src/pages/CadastrosBase/OperacoesFiscais/prototype/OperacoesIntentList.tsx`
- `src/pages/CadastrosBase/OperacoesFiscais/prototype/OperationCfopFields.tsx`
- `src/pages/CadastrosBase/OperacoesFiscais/prototype/OperationCompareDialog.tsx`
- `src/pages/CadastrosBase/OperacoesFiscais/prototype/OperationCopiesDialog.tsx`
- `src/pages/CadastrosBase/OperacoesFiscais/prototype/OperationDetailPage.test.tsx`
- `src/pages/CadastrosBase/OperacoesFiscais/prototype/OperationDetailView.tsx`
- `src/pages/CadastrosBase/OperacoesFiscais/prototype/OperationListCreate.test.tsx`
- `src/pages/CadastrosBase/OperacoesFiscais/prototype/OperationListRules.test.ts`
- `src/pages/CadastrosBase/OperacoesFiscais/prototype/OperationListRules.ts`
- `src/pages/CadastrosBase/OperacoesFiscais/prototype/OperationPackageDialog.tsx`
- `src/pages/CadastrosBase/OperacoesFiscais/prototype/OperationPreviewPanel.tsx`
- `src/pages/CadastrosBase/OperacoesFiscais/prototype/OperationTaxationSection.tsx`
- `src/pages/CadastrosBase/OperacoesFiscais/prototype/OperationTypeCompareDialog.tsx`
- `src/pages/CadastrosBase/OperacoesFiscais/prototype/OperationTypeCreateDialog.tsx`
- `src/pages/CadastrosBase/OperacoesFiscais/prototype/OperationTypeFormFields.tsx`
- `src/pages/CadastrosBase/OperacoesFiscais/prototype/OperationTypeRelated.tsx`
- `src/pages/CadastrosBase/OperacoesFiscais/prototype/operationFiscalForm.test.ts`
- `src/pages/CadastrosBase/OperacoesFiscais/prototype/operationFiscalForm.ts`
- `src/pages/CadastrosBase/OperacoesFiscais/similarOperations.test.ts`
- `src/pages/CadastrosBase/OperacoesFiscais/similarOperations.ts`
- `src/pages/CadastrosBase/Perfil/prototype/ProfileCompareDialog.tsx`
- `src/pages/CadastrosBase/Perfil/prototype/ProfileDetailPage.tsx`
- `src/pages/CadastrosBase/Perfil/prototype/ProfilesListPage.tsx`
- `src/pages/CadastrosBase/Perfil/prototype/profilesService.ts`
- `src/pages/CadastrosBase/Perfil/prototype/profilesView.ts`
- `src/pages/CadastrosBase/PlanAccount/prototype/AccountImportDialog.tsx`
- `src/pages/CadastrosBase/PlanAccount/prototype/PlanoContaDetail.tsx`
- `src/pages/CadastrosBase/PlanAccount/prototype/PlanoContasList.tsx`
- `src/pages/CadastrosBase/PlanAccount/prototype/accountView.tsx`
- `src/pages/CadastrosBase/Produtos/Catalogo/prototype/ProductFiscalDialogs.tsx`
- `src/pages/CadastrosBase/Produtos/Catalogo/prototype/ProductFiscalStep.tsx`
- `src/pages/CadastrosBase/Produtos/Catalogo/prototype/ProductFiscalSummary.tsx`
- `src/pages/CadastrosBase/Produtos/Catalogo/prototype/ProductRecordForm.tsx`
- `src/pages/CadastrosBase/Produtos/Catalogo/prototype/ProductRecordModal.tsx`
- `src/pages/CadastrosBase/Produtos/Catalogo/prototype/ProductRecordSections.tsx`
- `src/pages/CadastrosBase/Produtos/Catalogo/prototype/ProdutoFicha.tsx`
- `src/pages/CadastrosBase/Produtos/Catalogo/prototype/ProdutosList.tsx`
- `src/pages/CadastrosBase/Produtos/Catalogo/prototype/productFiscalView.tsx`
- `src/pages/CadastrosBase/Produtos/Catalogo/prototype/productRecordService.ts`
- `src/pages/CadastrosBase/ServicosAgricolas/CreateOrUpdateServico.tsx`
- `src/pages/CadastrosBase/ServicosAgricolas/FilterSideServicos.tsx`
- `src/pages/CadastrosBase/ServicosAgricolas/HeaderTable.tsx`
- `src/pages/CadastrosBase/ServicosAgricolas/index.tsx`
- `src/pages/CadastrosBase/ServicosAgricolas/serviceRules.test.ts`
- `src/pages/CadastrosBase/ServicosAgricolas/serviceRules.ts`
- `src/pages/CadastrosBase/ServicosAgricolas/serviceService.ts`
- `src/pages/CadastrosBase/TiposServico/CreateOrUpdateTipoServico.tsx`
- `src/pages/CadastrosBase/TiposServico/FilterSideTiposServico.tsx`
- `src/pages/CadastrosBase/TiposServico/HeaderTable.tsx`
- `src/pages/CadastrosBase/TiposServico/index.tsx`
- `src/pages/CadastrosBase/TiposServico/serviceTypeParams.test.ts`
- `src/pages/CadastrosBase/TiposServico/serviceTypeParams.ts`
- `src/pages/CadastrosBase/TiposServico/serviceTypeRoutes.ts`
- `src/pages/CadastrosBase/TiposServico/serviceTypeService.ts`
- `src/pages/Configuracoes/CatalogoPlanoContas/prototype/CatalogDialogs.tsx`
- `src/pages/Configuracoes/CatalogoPlanoContas/prototype/CatalogoPlanoContas.tsx`
- `src/pages/Configuracoes/IdentidadeVisual/BrandPreview.tsx`
- `src/pages/Configuracoes/IdentidadeVisual/index.tsx`
- `src/pages/Errors/copy.ts`
- `src/pages/Errors/index.tsx`
- `src/pages/Financeiro/ContasAPagar/prototype/ExpenseKitApportionment.tsx`
- `src/pages/Financeiro/ContasAPagar/prototype/PayablePrototypeDetail.tsx`
- `src/pages/Financeiro/ContasAPagar/prototype/PayablesPrototypeList.tsx`
- `src/pages/Financeiro/ContasAPagar/prototype/payablesService.ts`
- `src/pages/Financeiro/ContasAPagar/prototype/payablesView.tsx`
- `src/pages/Financeiro/MovCaixaBancario/prototype/MovementKitApportionment.tsx`
- `src/pages/Financeiro/prototype/FinancialApportionment.tsx`
- `src/pages/Fiscal/Devolucao/prototype/ReturnFromDocumentPage.tsx`
- `src/pages/Fiscal/Dfe/prototype/ReceivedDocumentsDialogs.tsx`
- `src/pages/Fiscal/Dfe/prototype/ReceivedDocumentsList.tsx`
- `src/pages/Fiscal/Dfe/prototype/receivedDocumentsView.tsx`
- `src/pages/Fiscal/EntregaFutura/prototype/FutureDeliveryPage.tsx`
- `src/pages/Fiscal/NfeEmitidas/prototype/IssuerNumberingVoids.tsx`
- `src/pages/Fiscal/NfeEmitidas/prototype/NfeEmitDialog.tsx`
- `src/pages/Fiscal/NfeEmitidas/prototype/NfeEventDialogs.tsx`
- `src/pages/Fiscal/NfeEmitidas/prototype/NfeEventsTab.tsx`
- `src/pages/Fiscal/NfeEmitidas/prototype/NfeFinancialSection.tsx`
- `src/pages/Fiscal/NfeEmitidas/prototype/NfeItemCard.tsx`
- `src/pages/Fiscal/NfeEmitidas/prototype/NfeItemFiscalDialog.tsx`
- `src/pages/Fiscal/NfeEmitidas/prototype/NfeItemIbsCbsSection.tsx`
- `src/pages/Fiscal/NfeEmitidas/prototype/NfeList.tsx`
- `src/pages/Fiscal/NfeEmitidas/prototype/NfePage.tsx`
- `src/pages/Fiscal/NfeEmitidas/prototype/NfeProductPanel.tsx`
- `src/pages/Fiscal/NfeEmitidas/prototype/VoidNumberingDialog.tsx`
- `src/pages/Fiscal/NfeEmitidas/prototype/nfeFiles.ts`
- `src/pages/Fiscal/NfeEmitidas/prototype/nfeItemTaxation.test.ts`
- `src/pages/Fiscal/NfeEmitidas/prototype/nfeItemTaxation.ts`
- `src/pages/Fiscal/NfeEmitidas/prototype/nfeView.tsx`
- `src/pages/Fiscal/NfeEmitidas/taxEngineWarnings.test.ts`
- `src/pages/Fiscal/NfeEmitidas/taxEngineWarnings.ts`
- `src/pages/Fiscal/prototype/RecordHistory.tsx`
- `src/pages/Fiscal/prototype/RecordRemoval.tsx`
- `src/pages/Fiscal/prototype/changeLogService.ts`
- `src/pages/Fiscal/prototype/chartOfAccountsService.ts`
- `src/pages/Fiscal/prototype/entryInvoiceCheck.test.ts`
- `src/pages/Fiscal/prototype/entryInvoiceCheck.ts`
- `src/pages/Fiscal/prototype/fiscalCatalogService.ts`
- `src/pages/Fiscal/prototype/fiscalSetupService.ts`
- `src/pages/Fiscal/prototype/fiscalSetupTexts.ts`
- `src/pages/Fiscal/prototype/fiscalTexts.ts`
- `src/pages/Fiscal/prototype/futureDeliveryService.ts`
- `src/pages/Fiscal/prototype/issuerFormCheck.ts`
- `src/pages/Fiscal/prototype/issuerService.ts`
- `src/pages/Fiscal/prototype/managementStructureService.ts`
- `src/pages/Fiscal/prototype/manualEntryRules.test.ts`
- `src/pages/Fiscal/prototype/manualEntryRules.ts`
- `src/pages/Fiscal/prototype/nfeCheck.ts`
- `src/pages/Fiscal/prototype/nfeService.ts`
- `src/pages/Fiscal/prototype/noteMessageService.ts`
- `src/pages/Fiscal/prototype/operationFiscalService.ts`
- `src/pages/Fiscal/prototype/productFiscalService.ts`
- `src/pages/Fiscal/prototype/receivedDocumentsRules.ts`
- `src/pages/Fiscal/prototype/receivedDocumentsService.ts`
- `src/pages/Fiscal/prototype/recordSheet.tsx`
- `src/pages/Fiscal/prototype/returnRules.ts`
- `src/pages/Fiscal/prototype/returnService.ts`
- `src/pages/Fiscal/prototype/taxExceptionService.ts`
- `src/pages/GroupHub/index.test.tsx`
- `src/pages/GroupHub/index.tsx`
- `src/pages/Incomes/prototype/IncomeKitApportionment.tsx`
- `src/pages/Invoices/prototype/EntryInvoicePage.tsx`
- `src/pages/Invoices/prototype/EntryItemDetail.tsx`
- `src/pages/Invoices/prototype/EntryPaymentSection.tsx`
- `src/pages/Login/slides.ts`
- `src/pages/Onboarding/Confirm/ConfirmSignup.test.tsx`
- `src/pages/Onboarding/Confirm/confirm-outcome.test.ts`
- `src/pages/Onboarding/Confirm/confirm-outcome.ts`
- `src/pages/Onboarding/Confirm/index.tsx`
- `src/pages/Onboarding/Onboarding.abandoned.test.tsx`
- `src/pages/Onboarding/Onboarding.flow.test.tsx`
- `src/pages/Onboarding/Onboarding.resume.test.tsx`
- `src/pages/Onboarding/PaymentConfirming.tsx`
- `src/pages/Onboarding/PaymentFallback.tsx`
- `src/pages/Onboarding/ResendBox.test.tsx`
- `src/pages/Onboarding/ResendBox.tsx`
- `src/pages/Onboarding/RetryAfterButton.test.tsx`
- `src/pages/Onboarding/RetryAfterButton.tsx`
- `src/pages/Onboarding/SupportLink.tsx`
- `src/pages/Onboarding/TurnstileWidget.test.tsx`
- `src/pages/Onboarding/TurnstileWidget.tsx`
- `src/pages/Onboarding/abandoned-draft.test.ts`
- `src/pages/Onboarding/abandoned-draft.ts`
- `src/pages/Onboarding/focus-first-error.ts`
- `src/pages/Onboarding/index.tsx`
- `src/pages/Onboarding/signup-errors.test.ts`
- `src/pages/Onboarding/signup-errors.ts`
- `src/pages/Onboarding/signup-payload.test.ts`
- `src/pages/Onboarding/signup-payload.ts`
- `src/pages/Onboarding/steps/ContractorCityPicker.tsx`
- `src/pages/Onboarding/steps/StepAccount.test.tsx`
- `src/pages/Onboarding/steps/StepAccount.tsx`
- `src/pages/Onboarding/steps/StepCheckEmail.tsx`
- `src/pages/Onboarding/steps/StepContractor.test.tsx`
- `src/pages/Onboarding/steps/StepContractor.tsx`
- `src/pages/Onboarding/steps/StepPayment.container.test.tsx`
- `src/pages/Onboarding/steps/StepPayment.tsx`
- `src/pages/Onboarding/test-helpers.ts`
- `src/pages/Onboarding/turnstile.ts`
- `src/pages/Onboarding/types.ts`
- `src/pages/Onboarding/useBillingConfig.ts`
- `src/pages/Onboarding/useCheckoutLiveness.test.tsx`
- `src/pages/Onboarding/useCheckoutLiveness.ts`
- `src/pages/Onboarding/useCompleteSignup.test.tsx`
- `src/pages/Onboarding/useCompleteSignup.ts`
- `src/pages/Onboarding/useResendCooldown.ts`
- `src/pages/Onboarding/useResumeOrder.ts`
- `src/pages/Onboarding/useSignupLegal.ts`
- `src/pages/Onboarding/useStartCheckout.test.tsx`
- `src/pages/Onboarding/useStartCheckout.ts`
- `src/pages/Operacional/Appropriations/AppropriationViewSections.tsx`
- `src/pages/Operacional/Appropriations/ReviewAppropriationExecutionModal.tsx`
- `src/pages/Operacional/Appropriations/appropriation-service-type-fields.test.ts`
- `src/pages/Operacional/Appropriations/appropriationServiceTypeLayout.test.ts`
- `src/pages/Operacional/Appropriations/appropriationServiceTypeLayout.ts`
- `src/pages/Operacional/Appropriations/appropriationValidation.test.ts`
- `src/pages/Operacional/Appropriations/appropriationValidation.ts`
- `src/pages/Operacional/Appropriations/useAppropriationLayout.ts`
- `src/pages/Operacional/Budget/BudgetItemSubLine.tsx`
- `src/pages/Operacional/Budget/BudgetItemTaxesDetail.tsx`
- `src/pages/Operacional/Budget/BudgetOperationSelect.tsx`
- `src/pages/Operacional/Budget/budget-format.test.ts`
- `src/pages/Operacional/Budget/budget-format.ts`
- `src/pages/Operacional/Budget/budget-item-discount.ts`
- `src/pages/Operacional/Budget/budget-operation.test.ts`
- `src/pages/Operacional/Budget/budget-operation.ts`
- `src/pages/Operacional/ServiceOrdersHub/index.test.tsx`
- `src/pages/Operacional/ServiceOrdersHub/index.tsx`
- `src/pages/Operacional/ServiceOrdersHub/serviceOrdersHubRoutes.test.ts`
- `src/pages/Operacional/ServiceOrdersHub/serviceOrdersHubRoutes.ts`
- `src/pages/Planos/Contratacao/Configurator.change.test.tsx`
- `src/pages/Planos/Contratacao/Configurator.clarity.test.tsx`
- `src/pages/Planos/Contratacao/Configurator.tsx`
- `src/pages/Planos/Contratacao/ContratacaoPlano.quantity.test.tsx`
- `src/pages/Planos/Contratacao/ContratacaoPlano.test.tsx`
- `src/pages/Planos/Contratacao/OrderChoicesSummary.tsx`
- `src/pages/Planos/Contratacao/PlanModuleMatrix.tsx`
- `src/pages/Planos/Contratacao/PlansOverview.test.tsx`
- `src/pages/Planos/Contratacao/PlansOverview.tsx`
- `src/pages/Planos/Contratacao/RequestResult.origin.test.tsx`
- `src/pages/Planos/Contratacao/RequestResult.tsx`
- `src/pages/Planos/Contratacao/catalog-adapter.test.ts`
- `src/pages/Planos/Contratacao/catalog-adapter.ts`
- `src/pages/Planos/Contratacao/catalog.ts`
- `src/pages/Planos/Contratacao/index.tsx`
- `src/pages/Planos/Contratacao/moduleAreas.ts`
- `src/pages/Planos/Contratacao/order.test.ts`
- `src/pages/Planos/Contratacao/order.ts`
- `src/pages/Planos/Contratacao/pricing-quantity.test.ts`
- `src/pages/Planos/Contratacao/pricing.test.ts`
- `src/pages/Planos/Contratacao/pricing.ts`
- `src/pages/Planos/Contratacao/subscription-errors.ts`
- `src/pages/Planos/Contratacao/text.ts`
- `src/pages/Planos/Contratacao/useSubmitSubscriptionRequest.refreshProfile.test.tsx`
- `src/pages/Planos/Contratacao/useSubmitSubscriptionRequest.test.ts`
- `src/pages/Planos/Contratacao/useSubmitSubscriptionRequest.ts`
- `src/pages/Planos/Contratacao/useSubscriptionCatalog.test.ts`
- `src/pages/Planos/Contratacao/useSubscriptionCatalog.ts`
- `src/pages/Public/RequestQuotation/RequestQuotationPublicIntro.tsx`
- `src/pages/Public/RequestQuotation/RequestQuotationPublicItems.tsx`
- `src/pages/Public/RequestQuotation/RequestQuotationPublicPasswordGate.tsx`
- `src/pages/Public/RequestQuotation/RequestQuotationPublicSubmitBar.tsx`
- `src/pages/Public/RequestQuotation/RequestQuotationPublicSuccess.tsx`
- `src/pages/Public/RequestQuotation/publicQuotationAccess.ts`
- `src/pages/Public/RequestQuotation/publicQuotationProgress.test.ts`
- `src/pages/Public/RequestQuotation/publicQuotationProgress.ts`
- `src/pages/Public/RequestQuotation/tableKeyboard.ts`
- `src/services/v2/Auth/dev-auth-bypass.ts`
- `src/services/v2/Auth/dev-demo-profiles.test.ts`
- `src/services/v2/Auth/dev-demo-profiles.ts`
- `src/services/v2/Billing/billing-public-service.ts`
- `src/services/v2/GoodsOrigins/goods-origin-service.ts`
- `src/services/v2/Operations/operation-options-service.ts`
- `src/services/v2/ServiceTypes/service-type-service.ts`
- `src/services/v2/Services/service-service.ts`
- `src/services/v2/Signup/signup-public-service.ts`
- `src/services/v2/Subscription/subscription-public-service.ts`
- `src/services/v2/Subscription/subscription-service.ts`
- `src/services/v2/TaxReform/tax-reform-service.test.ts`
- `src/services/v2/TaxReform/tax-reform-service.ts`
- `src/styles/recipes/dialog.ts`
- `src/test/fixtures/subscription/pricing-cases-quantity.json`
- `src/utils/access-state.ts`
- `src/utils/accountImportPreview.test.ts`
- `src/utils/accountImportPreview.ts`
- `src/utils/activityToOperations.test.ts`
- `src/utils/activityToOperations.ts`
- `src/utils/apportionmentRules.test.ts`
- `src/utils/apportionmentRules.ts`
- `src/utils/approvalSimulator.test.ts`
- `src/utils/approvalSimulator.ts`
- `src/utils/cfopScenario.test.ts`
- `src/utils/cfopScenario.ts`
- `src/utils/changeLogRules.test.ts`
- `src/utils/changeLogRules.ts`
- `src/utils/chartOfAccountsSync.test.ts`
- `src/utils/chartOfAccountsSync.ts`
- `src/utils/costCenterRules.test.ts`
- `src/utils/costCenterRules.ts`
- `src/utils/documentNumberRules.test.ts`
- `src/utils/documentNumberRules.ts`
- `src/utils/entryInvoiceFinance.test.ts`
- `src/utils/entryInvoiceFinance.ts`
- `src/utils/financialCategoryRules.test.ts`
- `src/utils/financialCategoryRules.ts`
- `src/utils/fiscalApiError.ts`
- `src/utils/fiscalCodeRules.test.ts`
- `src/utils/fiscalCodeRules.ts`
- `src/utils/fiscalDecisions0712.test.ts`
- `src/utils/fiscalSetupChecklist.test.ts`
- `src/utils/fiscalSetupChecklist.ts`
- `src/utils/fiscalValueOverride.test.ts`
- `src/utils/fiscalValueOverride.ts`
- `src/utils/futureDeliveryBalance.test.ts`
- `src/utils/futureDeliveryBalance.ts`
- `src/utils/invoiceItemDestination.test.ts`
- `src/utils/invoiceItemDestination.ts`
- `src/utils/issuerActivation.test.ts`
- `src/utils/issuerActivation.ts`
- `src/utils/nfeFinancialEffect.test.ts`
- `src/utils/nfeFinancialEffect.ts`
- `src/utils/nfePreValidation.test.ts`
- `src/utils/nfePreValidation.ts`
- `src/utils/noteMessages.test.ts`
- `src/utils/noteMessages.ts`
- `src/utils/notificationRouting.test.ts`
- `src/utils/notificationRouting.ts`
- `src/utils/operationTypeModels.test.ts`
- `src/utils/operationTypeModels.ts`
- `src/utils/payableFromPurchase.test.ts`
- `src/utils/payableFromPurchase.ts`
- `src/utils/productFiscalCompleteness.test.ts`
- `src/utils/productFiscalCompleteness.ts`
- `src/utils/productRecordRules.test.ts`
- `src/utils/productRecordRules.ts`
- `src/utils/profileTasks.test.ts`
- `src/utils/profileTasks.ts`
- `src/utils/quotationProposals.test.ts`
- `src/utils/quotationProposals.ts`
- `src/utils/requestQuotationPassword.test.ts`
- `src/utils/requestQuotationPassword.ts`
- `src/utils/requisitionCostCenter.test.ts`
- `src/utils/requisitionCostCenter.ts`
- `src/utils/returnBalance.test.ts`
- `src/utils/returnBalance.ts`
- `src/utils/supplierGroups.test.ts`
- `src/utils/supplierGroups.ts`
- `src/utils/supplierProductMemory.test.ts`
- `src/utils/supplierProductMemory.ts`
- `src/utils/supplierRecordRules.test.ts`
- `src/utils/supplierRecordRules.ts`
- `src/utils/taxExceptionPrecedence.test.ts`
- `src/utils/taxExceptionScope.test.ts`
- `src/utils/taxExceptionScope.ts`
- `src/utils/taxPrecedence.test.ts`
- `src/utils/taxPrecedence.ts`
- `src/utils/voidNumberingRange.test.ts`
- `src/utils/voidNumberingRange.ts`

## 2. Kit de componentes (onde cada um é usado)
Ordenado por nº de consumidores. Antes de criar componente novo, procure aqui (Lei: kit primeiro).

| Componente | Arquivo | Para quê | Consumidores |
|---|---|---|---:|
| `toaster` | `src/components/ui/toaster.tsx` |  | 512 |
| `PageHeader` | `src/components/ui/PageHeader.tsx` | Título de página (DS `PageHeader`): título 24px em negrito, contador opcional em pílula e | 199 |
| `ListToolbar` | `src/components/ui/ListToolbar.tsx` | Barra das listagens (DS `ListToolbar`): busca inline + botão "Filtros" na mesma linha. | 106 |
| `ButtonFilter` | `src/components/ButtonFilter.tsx` | Botão "Filtros" das listagens (DS `FilterButton`): borda 1.5px; com filtros ativos vira verde | 96 |
| `StatusTag` | `src/components/ui/StatusTag.tsx` | Tag de SITUAÇÃO para a própria linha da tabela: pílula com o fundo na cor da situação e o texto | 77 |
| `SimpleTable` | `src/components/ui/SimpleTable.tsx` | Tabela de leitura (sem paginação/ordenação): cabeçalho em caixa-alta no padrão do DS, linhas com | 69 |
| `BlockNotice` | `src/components/ui/BlockNotice.tsx` | C-16 — Mensagem de bloqueio (ESP-01; onda F1 da fila fiscal, 02/12/2026). Explica por que algo não é | 50 |
| `HintIcon` | `src/components/ui/HintIcon.tsx` | Ícone de ajuda (DS "hint"): o "i" esmaecido com a explicação curta no tooltip. Fonte única do | 49 |
| `FormSection` | `src/components/FormSection/index.tsx` | Adaptação Chakra v3 (não cópia) do `FormSection` do design system `cerne` | 45 |
| `Badge` | `src/components/ui/Badge.tsx` | Selo de status/classificação — porte fiel de `Badge.tsx` do design system `cerne`: | 43 |
| `Icon` | `src/components/ui/Icon.tsx` | Ícone do sistema — porte fiel de `Icon.tsx` do design system `cerne`. Única forma de | 42 |
| `checkbox` | `src/components/ui/checkbox.tsx` |  | 39 |
| `switch` | `src/components/ui/switch.tsx` |  | 39 |
| `ToggleRow` | `src/components/ui/ToggleRow.tsx` | Campo booleano em linha (DS `ToggleRow`): interruptor + rótulo e, opcional, ícone de ajuda com | 25 |
| `SegmentedControl` | `src/components/ui/SegmentedControl.tsx` | Controle segmentado (2–4 opções mutuamente exclusivas, uma sempre ativa). Ex.: Vincular a | 19 |
| `ProportionalConfirmDialog` | `src/components/ui/ProportionalConfirmDialog.tsx` | C-05 — Confirmação proporcional (ESP-01; onda F1 da fila fiscal, 02/12/2026). Dois níveis (regra 4): a | 18 |
| `ActionFooter` | `src/components/ui/ActionFooter.tsx` | Rodapé e barra de ações padrão (decisão do dono, 08/12/2026 — | 17 |
| `tooltip` | `src/components/ui/tooltip.tsx` |  | 16 |
| `ChangeSaveDialog` | `src/components/ui/ChangeSaveDialog.tsx` | Gravação de configuração (ESP-04; onda F2 da fila fiscal, 02/12/2026). Antes de salvar, a pessoa vê o que a | 15 |
| `GlossaryLink` | `src/components/ui/GlossaryLink.tsx` | Glossário canônico — "O que significa?" (ESP-07, aceite 4; onda F1 da fila fiscal, 02/12/2026). Link | 13 |
| `RepeaterList` | `src/components/ui/RepeaterList.tsx` | Lista dinâmica (adicionar/remover linhas) — DS `RepeaterList`. A moldura (vazio tracejado, | 12 |
| `StepHeader` | `src/components/ui/StepHeader.tsx` | Cabeçalho de etapa de wizard — porte fiel de `StepHeader.tsx` do design system | 12 |
| `ImpactPanel` | `src/components/ui/ImpactPanel.tsx` | C-03 — Painel de impacto (ESP-01 e ESP-04; onda F1 da fila fiscal, 02/12/2026). Mostra, ANTES de salvar, o | 11 |
| `CompletenessIndicator` | `src/components/ui/CompletenessIndicator.tsx` | C-10 — Indicador de completude (ESP-01; onda F1 da fila fiscal, 02/12/2026). Mostra o que falta num produto, | 10 |
| `GuidedEmptyState` | `src/components/ui/GuidedEmptyState.tsx` | C-08 — Estado vazio guiado (ESP-01; onda F1 da fila fiscal, 02/12/2026). Lista de configuração vazia nunca | 10 |
| `RecordHeader` | `src/components/ui/RecordHeader.tsx` | Cabeçalho fixo de ficha de cadastro (07/12/2026): fica no topo enquanto a ficha rola e mostra o resumo do registro | 10 |
| `RecordTabList` | `src/components/ui/RecordTabList.tsx` | Abas de ficha de cadastro com contador de erros (07/12/2026): a lista de abas (`Tabs.List`, variante outline, a | 10 |
| `ValueOrigin` | `src/components/ui/ValueOrigin.tsx` | C-01 — Origem do valor (ESP-01; onda F1 da fila fiscal, 02/12/2026). Etiqueta discreta ao lado de um valor | 10 |
| `LastChange` | `src/components/ui/LastChange.tsx` | Última alteração (07/12/2026): a data (dd/mm/aaaa) e, embaixo, quem alterou, para a coluna "Última alteração" das | 8 |
| `StepBody` | `src/components/ui/StepBody.tsx` | Corpo de uma etapa de wizard (DS): conteúdo centralizado, largura máxima 760px. | 8 |
| `StepFooter` | `src/components/ui/StepFooter.tsx` | Rodapé padrão de formulário multi-etapas — porte fiel de `StepFooter.tsx` do | 8 |
| `SidePanel` | `src/components/ui/SidePanel.tsx` | Painel lateral (onda F6 da fila fiscal, 03/12/2026). Resolve algo sem sair da tela: completar o produto a partir | 7 |
| `CostApportionment` | `src/components/ui/CostApportionment.tsx` | C-18 — Rateio (ESP-01 e ESP-30; onda F2 da fila fiscal, 02/12/2026). Classifica um valor por categoria | 6 |
| `EventTimeline` | `src/components/ui/EventTimeline.tsx` | Linha do tempo de EVENTOS (histórico, trâmite, auditoria): um ponto colorido | 6 |
| `ViewSelect` | `src/components/ui/ViewSelect.tsx` | Seletor de VISÃO de uma lista: um botão só, na linha da busca (mesma altura), | 6 |
| `radio` | `src/components/ui/radio.tsx` | ----------------------------------------------------------------------------- | 6 |
| `EnvironmentBanner` | `src/components/ui/EnvironmentBanner.tsx` | C-09 — Faixa de ambiente (Doc. 2, §6.3; onda F4 da fila fiscal, 03/12/2026). Evita emitir no ambiente errado: | 5 |
| `FiscalCodeSelect` | `src/components/ui/FiscalCodeSelect.tsx` | C-02 — Seletor de código fiscal (ESP-01 e ESP-02; onda F1 da fila fiscal, 02/12/2026). Escolhe CFOP, | 5 |
| `steps` | `src/components/ui/steps.tsx` | ----------------------------------------------------------------------------- | 5 |
| `AdvancedSection` | `src/components/ui/AdvancedSection.tsx` | C-14 — Seção avançada recolhível (ESP-01; onda F1 da fila fiscal, 02/12/2026). Esconde o técnico (ex.: | 4 |
| `DashboardGrid` | `src/components/ui/DashboardGrid.tsx` | ----------------------------------------------------------------------------- | 4 |
| `FieldNote` | `src/components/ui/FieldNote.tsx` | Nota de campo (nota de entrada, 04/12/2026; pedido do dono: o destino do item empurrava o campo "Armazém" uma linha | 4 |
| `RemainingBalance` | `src/components/ui/RemainingBalance.tsx` | Indicador "ao vivo" de saldo de uma divisão (rateio): mostra quanto já foi distribuído do | 4 |
| `SettingsPanel` | `src/components/ui/SettingsPanel.tsx` | Caixa cinza de ÁREA numa tela de parametrização (decisão do dono, 08/12/2026): separa os blocos | 4 |
| `StepIndicator` | `src/components/ui/StepIndicator.tsx` | Indicador de etapas de configurador (estilo "simulador"): quadradinho numerado + rótulo, | 4 |
| `SummaryPanel` | `src/components/ui/SummaryPanel.tsx` | Painel de RESUMO escuro, fixo à direita de um configurador (modelo "simulador"): título com | 4 |
| `ToggleCard` | `src/components/ui/ToggleCard.tsx` | Cartão de seleção (DS `ToggleSection variant="card"`): ícone + caixa de marcar no topo, título e | 4 |
| `dialog` | `src/components/ui/dialog.tsx` |  | 4 |
| `BulkActionBar` | `src/components/ui/BulkActionBar.tsx` | Barra de ações em lote (DS `BulkActionBar`): aparece quando há itens selecionados, mostra a | 3 |
| `ChoiceCardGroup` | `src/components/ui/ChoiceCardGroup.tsx` | Grupo de cartões de escolha única (rádio): título, valor e descrição curta por opção. | 3 |
| `FormSurface` | `src/components/ui/FormSurface.tsx` | Superfície de formulário que pode ser MODAL (`dialog`, o `CustomDialog` de sempre) ou PAINEL | 3 |
| `ItemBalance` | `src/components/ui/ItemBalance.tsx` | C-17 — Saldo por item (ESP-01; onda F7a da fila fiscal, 03/12/2026). Mostra quanto ainda pode ser recebido, | 3 |
| `PageCard` | `src/components/ui/PageCard.tsx` | Casca visual compartilhada (bg/shadow/radius + overflow hidden), fonte única | 3 |
| `ChangeHistory` | `src/components/ui/ChangeHistory.tsx` | C-04 — Histórico do registro (ESP-01 e ESP-04; onda F1 da fila fiscal, 02/12/2026). Linha do tempo das | 2 |
| `HubPage` | `src/components/ui/HubPage.tsx` | Casca das telas de CENTRAL (central genérica de agrupador `/central/:groupId` | 2 |
| `ImageEditorDialog` | `src/components/ui/ImageEditorDialog.tsx` | Modal "Editar imagem" (referência de UX do pedido): prévia quadrada do recorte, régua de escala, | 2 |
| `IntentSelect` | `src/components/ui/IntentSelect.tsx` | C-11 — Seletor por intenção (onda F5 da fila fiscal, 03/12/2026). Escolhe uma Operação (ou o modelo de onde ela | 2 |
| `ModuleLinkCard` | `src/components/ui/ModuleLinkCard.tsx` | Card que leva a um módulo: ícone, título, uma linha de apoio e, opcionalmente, uma tag de | 2 |
| `PreValidationPanel` | `src/components/ui/PreValidationPanel.tsx` | C-06 — Pré-validação (ESP-15, regra 10; onda F6 da fila fiscal, 03/12/2026). Acha o erro antes da SEFAZ: lista | 2 |
| `StepTrack` | `src/components/ui/StepTrack.tsx` | Linha de ETAPAS de um processo (ex.: Pedido → Cotação → Aprovação → …): um | 2 |
| `password-input` | `src/components/ui/password-input.tsx` |  | 2 |
| `BreadcrumbTrail` | `src/components/ui/BreadcrumbTrail.tsx` | Trilha de navegação — porte fiel de `Breadcrumb.tsx` do design system `cerne`: | 1 |
| `CheckOptionRow` | `src/components/ui/CheckOptionRow.tsx` | Linha de opção com caixa de marcar: ícone, nome + descrição e valor em selo à direita. | 1 |
| `ColorSwatchPicker` | `src/components/ui/ColorSwatchPicker.tsx` | Escolha única de cor por amostras redondas (ex.: cor de marca na Identidade visual, 08/12/2026). | 1 |
| `ConfidenceMeter` | `src/components/ui/ConfidenceMeter.tsx` | Medidor de confiança (0–100) por FAIXA: alta ≥90 (verde), média 60–89 (âmbar), baixa <60 | 1 |
| `DashedActionButton` | `src/components/ui/DashedActionButton.tsx` | Ação secundária em contorno tracejado, com seta à direita (ex.: "Copiar resumo da proposta →"), | 1 |
| `EntryTable` | `src/components/ui/EntryTable.tsx` | Cadastro em linha + tabela que acumula (08/12/2026; padrão das Alçadas de compra, `ApprovalRuleLevels`): os campos | 1 |
| `ErrorStatusPage` | `src/components/ui/ErrorStatusPage.tsx` | Tela cheia de ERRO por status HTTP (design "404" do Figma GB-CERNE, nó 54212:6543): barra com | 1 |
| `GiaTierCard` | `src/components/ui/GiaTierCard.tsx` | Cartão de um nível da GIA (assistente de IA): nome do nível e plano onde vem, métricas (janela de | 1 |
| `ItemConference` | `src/components/ui/ItemConference.tsx` | C-12 — Conferência item a item (ESP-01; onda F7a da fila fiscal, 03/12/2026). Casa o documento (a nota) com a | 1 |
| `LocationField` | `src/components/ui/LocationField.tsx` | Local registrado (latitude e longitude) em campo só de leitura, com o link "Ver no mapa" embaixo, que abre o | 1 |
| `LogoUploadField` | `src/components/ui/LogoUploadField.tsx` | Campo de envio de imagem com pré-visualização (ex.: logos da Identidade visual, 08/12/2026). | 1 |
| `MatchCandidateCard` | `src/components/ui/MatchCandidateCard.tsx` | Cartão de candidato de conciliação: título + subtítulo, MOTIVOS do casamento (✓ atendido, | 1 |
| `ModuleLinkGrid` | `src/components/ui/ModuleLinkGrid.tsx` | ----------------------------------------------------------------------------- | 1 |
| `PasswordChecklist` | `src/components/ui/PasswordChecklist.tsx` | Regras da senha conferidas enquanto a pessoa digita (08/12/2026, Criar conta): cada regra vira verde com o ícone | 1 |
| `PaymentSuccessOverlay` | `src/components/ui/PaymentSuccessOverlay.tsx` | Celebração do checkout concluído, em TELA CHEIA (ON-1C, §8.1 de | 1 |
| `PendencyList` | `src/components/ui/PendencyList.tsx` | Lista de pendências de um cálculo (22/12/2026; ajustes fiscais de 18 a 21/12: pendências do motor de tributação no | 1 |
| `PlanCompareStrip` | `src/components/ui/PlanCompareStrip.tsx` | Faixa de comparação rápida entre planos para a MESMA configuração: um botão por plano com o | 1 |
| `PlanOptionCard` | `src/components/ui/PlanOptionCard.tsx` | Cartão selecionável de plano (Pro / Deluxe / Enterprise): nome na cor do plano, | 1 |
| `PlanTierCard` | `src/components/ui/PlanTierCard.tsx` | Cartão de um plano na "escada" de planos (visão de resumo): faixa de cor no topo, nome e | 1 |
| `PlannedValueField` | `src/components/ui/PlannedValueField.tsx` | Valor PREVISTO ao lado do realizado (07/12/2026; nasceu na validação do Apontamento, decisão D4 do dono: o previsto | 1 |
| `ProgressRing` | `src/components/ui/ProgressRing.tsx` | Anel de progresso (0–100) com o percentual no centro. Puro CSS (conic-gradient): | 1 |
| `QuantityField` | `src/components/ui/QuantityField.tsx` | Quantidade de uma medida do plano (cabeças ou hectares): o mesmo `QuantityStepper` dos acessos | 1 |
| `QuantityStepper` | `src/components/ui/QuantityStepper.tsx` | Seletor de quantidade INTEIRA: régua (opcional) e − [número] + (campo editável) na mesma linha. | 1 |
| `QueueTabs` | `src/components/ui/QueueTabs.tsx` | Abas de "fila de trabalho" com contador por aba (ex.: Para revisar 8 · Sugestões 3). | 1 |
| `RadioCardGroup` | `src/components/ui/RadioCardGroup.tsx` | Cartões de escolha única com CONTEÚDO LIVRE (decisão do dono, 08/12/2026: "o próprio fluxo é | 1 |
| `ReconciliationDetailPanel` | `src/components/ui/ReconciliationDetailPanel.tsx` | Painel de detalhe da transação selecionada (lado direito do workspace): cabeçalho com | 1 |
| `ReconciliationRow` | `src/components/ui/ReconciliationRow.tsx` | Linha de transação bancária na fila de conciliação: ícone de direção (entrada/saída), | 1 |
| `ReconciliationSummary` | `src/components/ui/ReconciliationSummary.tsx` | Faixa de resumo da conciliação: indicadores em R$ (com dica) + anel de progresso. | 1 |
| `ReconciliationWorkspace` | `src/components/ui/ReconciliationWorkspace.tsx` | Casca mestre–detalhe da conciliação (evolução do `ReconciliationWorkspace` do DS, que | 1 |
| `SelectionList` | `src/components/ui/SelectionList.tsx` | Lista de seleção múltipla para painel (decisão do dono, 08/12/2026: na ficha do Aprovador, "Fazendas que controla" | 1 |
| `SetupChecklist` | `src/components/ui/SetupChecklist.tsx` | Checklist de configuração (07/12/2026). Peças para telas do tipo "o que falta fazer", pensadas para quem lê com | 1 |
| `TotalsSummary` | `src/components/ui/TotalsSummary.tsx` | Resumo de totais de um documento (22/12/2026, refino do orçamento): rótulo à esquerda e valor à direita, uma linha | 1 |
| `UpgradeHint` | `src/components/ui/UpgradeHint.tsx` | Aviso de troca de plano que vale a pena (08/12/2026, contratação e Criar conta): compara, na hora, o que a pessoa | 1 |
| `BandSlider` | `src/components/ui/BandSlider.tsx` | Régua deslizante dividida em faixas iguais (ex.: faixas de tamanho da fazenda): valores dos | 0 |
| `EffectiveDateField` | `src/components/ui/EffectiveDateField.tsx` | C-15 — Vigência (ESP-01 e ESP-04; onda F1 da fila fiscal, 02/12/2026). Campo "Vale a partir de" com padrão | 0 |
| `provider` | `src/components/ui/provider.tsx` |  | 0 |
| `toaster-original-chakra` | `src/components/ui/toaster-original-chakra.tsx` |  | 0 |
| `Pagination` | `src/components/Pagination.tsx` | Paginação ligada à tabela (`useTable`). Visual fiel ao `Pagination.tsx` do design | 0 |
| `SelectPagination` | `src/components/SelectPagination.tsx` |  | 0 |

## 3. Tokens de tema novos (semânticos)
- `src/styles/theme/semantic/light.ts` — 26 tokens novos: `focusGlow`, `strongText`, `selectedBG`, `selectedText`, `selectedChipBG`, `settingsPanelBG`, `planPro`, `planDeluxe`, `planEnterprise`, `onPlan`, `summaryLine`, `summaryLineStrong`, `summaryFill`, `summaryFillMid`, `summaryFillActive`, `summaryNoteBG`, `addonSoftBG`, `summaryBg`, `summaryAccent`, `summaryText`, `summaryMuted`, `summaryFaint`, `summaryIcon`, `summaryPositive`, `summaryAdded`, `addonText`
- `src/styles/theme/semantic/dark.ts` — 26 tokens novos: `focusGlow`, `strongText`, `selectedBG`, `selectedText`, `selectedChipBG`, `settingsPanelBG`, `planPro`, `planDeluxe`, `planEnterprise`, `onPlan`, `summaryLine`, `summaryLineStrong`, `summaryFill`, `summaryFillMid`, `summaryFillActive`, `summaryNoteBG`, `addonSoftBG`, `summaryBg`, `summaryAccent`, `summaryText`, `summaryMuted`, `summaryFaint`, `summaryIcon`, `summaryPositive`, `summaryAdded`, `addonText`

## 4. Telas migradas por padrão
### PageHeader (título/descrição de listagem do DS)
199 telas.
  - `src/pages/Administrativo/Adiantamento/index.tsx`
  - `src/pages/Administrativo/AtividadesRecentes/index.tsx`
  - `src/pages/Administrativo/Autorizacao/index.tsx`
  - `src/pages/Administrativo/BaixaEstoque/index.tsx`
  - `src/pages/Administrativo/Compras/index.tsx`
  - `src/pages/Administrativo/CorrecaoEstoque/index.tsx`
  - `src/pages/Administrativo/Cotacoes/index.tsx`
  - `src/pages/Administrativo/Cotacoes/prototype/QuotationEntityList.tsx`
  - `src/pages/Administrativo/Documentos/index.tsx`
  - `src/pages/Administrativo/EntradaInsumos/index.tsx`
  - `src/pages/Administrativo/Equipes/index.tsx`
  - `src/pages/Administrativo/Eventos/index.tsx`
  - `src/pages/Administrativo/Fabrica/index.tsx`
  - `src/pages/Administrativo/Faltas/index.tsx`
  - `src/pages/Administrativo/FuncionarioXEventos/index.tsx`
  - `src/pages/Administrativo/Funcoes/index.tsx`
  - `src/pages/Administrativo/HistoricoAlteracoes/prototype/ChangeHistoryPage.tsx`
  - `src/pages/Administrativo/MeusProcessos/index.tsx`
  - `src/pages/Administrativo/OrdensCompra/index.tsx`
  - `src/pages/Administrativo/OrdensCompra/parametrizacoes/ApproversList.tsx`
  - `src/pages/Administrativo/OrdensCompra/prototype/PurchaseOrderEntityList.tsx`
  - `src/pages/Administrativo/Recebimentos/index.tsx`
  - `src/pages/Administrativo/RegistroEventos/index.tsx`
  - `src/pages/Administrativo/Rejeitados/index.tsx`
  - `src/pages/Administrativo/SaldoEstoque/index.tsx`
  - `src/pages/Administrativo/Sla/index.tsx`
  - `src/pages/Administrativo/Solicitacao/index.tsx`
  - `src/pages/BaseRegistrations/AccountingGroupers/index.tsx`
  - `src/pages/BaseRegistrations/AdditionalInfo/index.tsx`
  - `src/pages/BaseRegistrations/AdditionalInfo/prototype/NoteMessagesList.tsx`
  - `src/pages/BaseRegistrations/Addressing/index.tsx`
  - `src/pages/BaseRegistrations/Apportionments/index.tsx`
  - `src/pages/BaseRegistrations/Banks/index.tsx`
  - `src/pages/BaseRegistrations/BatchAreas/index.tsx`
  - `src/pages/BaseRegistrations/BatchGrazings/index.tsx`
  - `src/pages/BaseRegistrations/BirthNotes/index.tsx`
  - `src/pages/BaseRegistrations/BodyScores/index.tsx`
  - `src/pages/BaseRegistrations/CategoryTypes/index.tsx`
  - `src/pages/BaseRegistrations/Contratantes/index.tsx`
  - `src/pages/BaseRegistrations/Cultivation/index.tsx`
  - `src/pages/BaseRegistrations/DiagnosisPregnancy/index.tsx`
  - `src/pages/BaseRegistrations/DiagnosticTechniques/index.tsx`
  - `src/pages/BaseRegistrations/DocumentTypes/index.tsx`
  - `src/pages/BaseRegistrations/DrinkingFountains/index.tsx`
  - `src/pages/BaseRegistrations/FamilyEquipments/index.tsx`
  - `src/pages/BaseRegistrations/Fodders/index.tsx`
  - `src/pages/BaseRegistrations/GoodsOrigins/index.tsx`
  - `src/pages/BaseRegistrations/Grazings/index.tsx`
  - `src/pages/BaseRegistrations/Groupers/index.tsx`
  - `src/pages/BaseRegistrations/Headbands/index.tsx`
  - `src/pages/BaseRegistrations/Ibpts/index.tsx`
  - `src/pages/BaseRegistrations/IdentificationTypes/index.tsx`
  - `src/pages/BaseRegistrations/Indexers/index.tsx`
  - `src/pages/BaseRegistrations/IssueDfeSyncTimes/index.tsx`
  - `src/pages/BaseRegistrations/LowReasons/index.tsx`
  - `src/pages/BaseRegistrations/Markers/index.tsx`
  - `src/pages/BaseRegistrations/Measurements/index.tsx`
  - `src/pages/BaseRegistrations/NfseRecebidas/index.tsx`
  - `src/pages/BaseRegistrations/ParameterWeights/index.tsx`
  - `src/pages/BaseRegistrations/Parameters/index.tsx`
  - … (+139; use `git grep -l "from '@/components/ui/PageHeader'" src/pages`)

### ListToolbar (busca inline + Filtros)
106 telas.
  - `src/pages/Administrativo/Autorizacao/index.tsx`
  - `src/pages/Administrativo/Compras/index.tsx`
  - `src/pages/Administrativo/Cotacoes/index.tsx`
  - `src/pages/Administrativo/Cotacoes/prototype/FinishQuotationDialog.tsx`
  - `src/pages/Administrativo/Cotacoes/prototype/QuotationEntityList.tsx`
  - `src/pages/Administrativo/Equipes/index.tsx`
  - `src/pages/Administrativo/Eventos/index.tsx`
  - `src/pages/Administrativo/Fabrica/index.tsx`
  - `src/pages/Administrativo/FuncionarioXEventos/index.tsx`
  - `src/pages/Administrativo/Funcoes/index.tsx`
  - `src/pages/Administrativo/HistoricoAlteracoes/prototype/ChangeHistoryPage.tsx`
  - `src/pages/Administrativo/MeusProcessos/index.tsx`
  - `src/pages/Administrativo/OrdensCompra/parametrizacoes/ApproversList.tsx`
  - `src/pages/Administrativo/OrdensCompra/prototype/PurchaseOrderEntityList.tsx`
  - `src/pages/Administrativo/Recebimentos/index.tsx`
  - `src/pages/Administrativo/Rejeitados/index.tsx`
  - `src/pages/Administrativo/SaldoEstoque/index.tsx`
  - `src/pages/Administrativo/Solicitacao/index.tsx`
  - `src/pages/Administrativo/Solicitacao/prototype/AcceptBySupplierPanel.tsx`
  - `src/pages/BaseRegistrations/AdditionalInfo/index.tsx`
  - `src/pages/BaseRegistrations/AdditionalInfo/prototype/NoteMessagesList.tsx`
  - `src/pages/BaseRegistrations/Apportionments/index.tsx`
  - `src/pages/BaseRegistrations/Banks/index.tsx`
  - `src/pages/BaseRegistrations/BirthNotes/index.tsx`
  - `src/pages/BaseRegistrations/BodyScores/index.tsx`
  - `src/pages/BaseRegistrations/CategoryTypes/index.tsx`
  - `src/pages/BaseRegistrations/Contratantes/index.tsx`
  - `src/pages/BaseRegistrations/DiagnosisPregnancy/index.tsx`
  - `src/pages/BaseRegistrations/DiagnosticTechniques/index.tsx`
  - `src/pages/BaseRegistrations/DrinkingFountains/index.tsx`
  - `src/pages/BaseRegistrations/FamilyEquipments/index.tsx`
  - `src/pages/BaseRegistrations/Groupers/index.tsx`
  - `src/pages/BaseRegistrations/Indexers/index.tsx`
  - `src/pages/BaseRegistrations/LowReasons/index.tsx`
  - `src/pages/BaseRegistrations/Markers/index.tsx`
  - `src/pages/BaseRegistrations/Measurements/index.tsx`
  - `src/pages/BaseRegistrations/NfseRecebidas/index.tsx`
  - `src/pages/BaseRegistrations/ParameterWeights/index.tsx`
  - `src/pages/BaseRegistrations/PaymentTerms/index.tsx`
  - `src/pages/BaseRegistrations/ProductGroups/index.tsx`
  - `src/pages/BaseRegistrations/ReversalExpenses/index.tsx`
  - `src/pages/BaseRegistrations/ServiceExpenses/index.tsx`
  - `src/pages/BaseRegistrations/TaxReform/shared/TaxReformListPanel.tsx`
  - `src/pages/BaseRegistrations/TaxRules/index.tsx`
  - `src/pages/BaseRegistrations/Troughs/index.tsx`
  - `src/pages/BaseRegistrations/TypeTitles/index.tsx`
  - `src/pages/BaseRegistrations/Warehouses/index.tsx`
  - `src/pages/CadastrosBase/Afiliados/index.tsx`
  - `src/pages/CadastrosBase/Atividades/index.tsx`
  - `src/pages/CadastrosBase/Autorizadores/index.tsx`
  - `src/pages/CadastrosBase/Batches/index.tsx`
  - `src/pages/CadastrosBase/Categorias/index.tsx`
  - `src/pages/CadastrosBase/Categorias/prototype/CategoriasList.tsx`
  - `src/pages/CadastrosBase/CategoriasAnimais/index.tsx`
  - `src/pages/CadastrosBase/CategoriasProduto/index.tsx`
  - `src/pages/CadastrosBase/CentroCusto/index.tsx`
  - `src/pages/CadastrosBase/CentroCusto/prototype/CentrosCustoList.tsx`
  - `src/pages/CadastrosBase/Cidades/index.tsx`
  - `src/pages/CadastrosBase/Clientes/index.tsx`
  - `src/pages/CadastrosBase/Contador/index.tsx`
  - … (+46; use `git grep -l "from '@/components/ui/ListToolbar'" src/pages`)

### ButtonFilter (botão Filtros do DS)
92 telas.
  - `src/pages/Administrativo/Adiantamento/index.tsx`
  - `src/pages/Administrativo/AtividadesRecentes/HeaderTable.tsx`
  - `src/pages/Administrativo/BaixaEstoque/HeaderTable.tsx`
  - `src/pages/Administrativo/CorrecaoEstoque/HeaderTable.tsx`
  - `src/pages/Administrativo/Devolucao/index.tsx`
  - `src/pages/Administrativo/Documentos/HeaderTable.tsx`
  - `src/pages/Administrativo/Earning/index.tsx`
  - `src/pages/Administrativo/EntradaInsumos/index.tsx`
  - `src/pages/Administrativo/Fabrica/FoodBeat/index.tsx`
  - `src/pages/Administrativo/Faltas/HeaderTable.tsx`
  - `src/pages/Administrativo/FarmTransfer/index.tsx`
  - `src/pages/Administrativo/Requisition/index.tsx`
  - `src/pages/Administrativo/WarehouseTransfer/index.tsx`
  - `src/pages/BaseRegistrations/AccountingGroupers/HeaderTable.tsx`
  - `src/pages/BaseRegistrations/BatchAreas/HeaderTable.tsx`
  - `src/pages/BaseRegistrations/DocumentTypes/HeaderTable.tsx`
  - `src/pages/BaseRegistrations/Headbands/HeaderTable.tsx`
  - `src/pages/BaseRegistrations/Parameters/HeaderTable.tsx`
  - `src/pages/CadastrosBase/Depreciacao/HeaderTable.tsx`
  - `src/pages/CadastrosBase/Produtos/Catalogo/HeaderTable.tsx`
  - `src/pages/CadastrosBase/Produtos/Classes/HeaderTable.tsx`
  - `src/pages/CadastrosBase/Rebanho/HeaderTable.tsx`
  - `src/pages/CadastrosBase/SaldoInicial/HeaderTable.tsx`
  - `src/pages/Configuracoes/Apps/HeaderTable.tsx`
  - `src/pages/Configuracoes/Help/HeaderTable.tsx`
  - `src/pages/Dashboards/AbcIndicators/HeaderDashboard.tsx`
  - `src/pages/Dashboards/AssetsDashboard/HeaderDashboard.tsx`
  - `src/pages/Dashboards/CashbookDashboard/HeaderDashboard.tsx`
  - `src/pages/Dashboards/DepreciationDashboard/HeaderDashboard.tsx`
  - `src/pages/Dashboards/FeedlotDashboard/HeaderDashboard.tsx`
  - `src/pages/Dashboards/FinancialDashboard/HeaderDashboard.tsx`
  - `src/pages/Dashboards/LivestockDashboard/HeaderDashboard.tsx`
  - `src/pages/Dashboards/RainfallDashboard/HeaderDashboard.tsx`
  - `src/pages/Dashboards/Suprimentos/index.tsx`
  - `src/pages/Dashboards/UserAnalysis/HeaderDashboard.tsx`
  - `src/pages/Financeiro/BudgetPlanning/HeaderBudgetPlanningTable.tsx`
  - `src/pages/Financeiro/Congelamentos/HeaderTable.tsx`
  - `src/pages/Financeiro/ContasAPagar/index.tsx`
  - `src/pages/Financeiro/ImportacaoMovBancarios/HeaderTable.tsx`
  - `src/pages/Financeiro/MercadoPago/HeaderTable.tsx`
  - `src/pages/Financeiro/MovCaixaBancario/HeaderTable.tsx`
  - `src/pages/Financeiro/OfxImport/HeaderTable.tsx`
  - `src/pages/Fiscal/AccountingEntry/HeaderTable.tsx`
  - `src/pages/Fiscal/CashBook/HeaderTable.tsx`
  - `src/pages/Fiscal/Cte/HeaderTable.tsx`
  - `src/pages/Fiscal/Mdfe/HeaderTable.tsx`
  - `src/pages/Fiscal/NfeEmitidas/index.tsx`
  - `src/pages/Frota/Abastecimentos/HeaderTable.tsx`
  - `src/pages/Frota/Manutencoes/HeaderTable.tsx`
  - `src/pages/Frota/ManutencoesPreventivas/HeaderTable.tsx`
  - `src/pages/Frota/Transferencias/HeaderTable.tsx`
  - `src/pages/Incomes/index.tsx`
  - `src/pages/Invoices/index.tsx`
  - `src/pages/Operacional/Appropriations/HeaderTable.tsx`
  - `src/pages/Operacional/BatchTransfers/HeaderTable.tsx`
  - `src/pages/Operacional/Carregamento/HeaderTable.tsx`
  - `src/pages/Operacional/DeathAnimals/HeaderTable.tsx`
  - `src/pages/Operacional/Diet/DietBeat/HeaderDietBeatTable.tsx`
  - `src/pages/Operacional/Diet/HeaderDietTable.tsx`
  - `src/pages/Operacional/DiscountTable/HeaderDiscountTableTable.tsx`
  - … (+32; use `git grep -l "from '@/components/ButtonFilter'" src/pages`)

### FormSection (seção de formulário)
45 telas.
  - `src/pages/Administrativo/HistoricoAlteracoes/prototype/ChangeHistoryPage.tsx`
  - `src/pages/Administrativo/OrdensCompra/parametrizacoes/ApproverForm.tsx`
  - `src/pages/Administrativo/OrdensCompra/parametrizacoes/ParameterVersioning.tsx`
  - `src/pages/BaseRegistrations/AdditionalInfo/prototype/NoteMessageDetail.tsx`
  - `src/pages/BaseRegistrations/AdditionalInfo/prototype/NoteMessageEditFields.tsx`
  - `src/pages/BaseRegistrations/AdditionalInfo/prototype/NoteMessagePreviewPanel.tsx`
  - `src/pages/BaseRegistrations/ProductGroups/CreateOrUpdateProductGroups.tsx`
  - `src/pages/BaseRegistrations/TaxReform/choice/OperationRulesBlock.tsx`
  - `src/pages/BaseRegistrations/TaxReform/shared/TaxReformListPanel.tsx`
  - `src/pages/CadastrosBase/Categorias/prototype/CategoriaDetail.tsx`
  - `src/pages/CadastrosBase/CentroCusto/CreateOrUpdateCentroCusto.tsx`
  - `src/pages/CadastrosBase/CentroCusto/prototype/CentroCustoDetail.tsx`
  - `src/pages/CadastrosBase/Emissores/prototype/EmissorDetail.tsx`
  - `src/pages/CadastrosBase/Emissores/prototype/IssuerEditFields.tsx`
  - `src/pages/CadastrosBase/Emissores/prototype/implantacao/AccountantStep.tsx`
  - `src/pages/CadastrosBase/Emissores/prototype/implantacao/CertificateStep.tsx`
  - `src/pages/CadastrosBase/Emissores/prototype/implantacao/IssuerStep.tsx`
  - `src/pages/CadastrosBase/Emissores/prototype/implantacao/PackageStep.tsx`
  - `src/pages/CadastrosBase/Fornecedores/prototype/SupplierRecordSections.tsx`
  - `src/pages/CadastrosBase/OperacoesFiscais/CreateOrUpdateOperacao.tsx`
  - `src/pages/CadastrosBase/OperacoesFiscais/TipoOperacaoFicha.tsx`
  - `src/pages/CadastrosBase/OperacoesFiscais/prototype/OperacaoDetail.tsx`
  - `src/pages/CadastrosBase/OperacoesFiscais/prototype/OperationTypeFormFields.tsx`
  - `src/pages/CadastrosBase/Perfil/prototype/ProfileDetailPage.tsx`
  - `src/pages/CadastrosBase/PlanAccount/CreateOrUpdatePlanAccount.tsx`
  - `src/pages/CadastrosBase/PlanAccount/prototype/PlanoContaDetail.tsx`
  - `src/pages/CadastrosBase/Produtos/Catalogo/ProductFormFields.tsx`
  - `src/pages/CadastrosBase/Produtos/Catalogo/ProdutoEstoqueFinanceiroTab.tsx`
  - `src/pages/CadastrosBase/Produtos/Catalogo/ProdutoFiscalTab.tsx`
  - `src/pages/CadastrosBase/Produtos/Catalogo/prototype/ProductFiscalStep.tsx`
  - `src/pages/CadastrosBase/Produtos/Catalogo/prototype/ProductFiscalSummary.tsx`
  - `src/pages/CadastrosBase/Produtos/Catalogo/prototype/ProductRecordForm.tsx`
  - `src/pages/CadastrosBase/Produtos/Catalogo/prototype/ProductRecordSections.tsx`
  - `src/pages/CadastrosBase/TiposServico/CreateOrUpdateTipoServico.tsx`
  - `src/pages/CadastrosBase/Usuarios/CreateOrUpdateUsuario.tsx`
  - `src/pages/Financeiro/Congelamentos/CreateOrUpdateFinancialFreeze.tsx`
  - `src/pages/Financeiro/ContasAPagar/prototype/PayablePrototypeDetail.tsx`
  - `src/pages/Fiscal/Devolucao/prototype/ReturnFromDocumentPage.tsx`
  - `src/pages/Fiscal/EntregaFutura/prototype/FutureDeliveryPage.tsx`
  - `src/pages/Fiscal/NfeEmitidas/prototype/NfePage.tsx`
  - `src/pages/Integracoes/SoftwareDominio/CreateOrUpdateIntegrationDominio.tsx`
  - `src/pages/Invoices/prototype/EntryInvoicePage.tsx`
  - `src/pages/Operacional/Rastreabilidade/Traceability/CreateOrUpdateTraceability.tsx`
  - `src/pages/Operacional/Rastreabilidade/TraceabilityConfig/CreateOrUpdateTraceabilityConfig.tsx`
  - `src/pages/Public/RequestQuotation/RequestQuotationPublicForm.tsx`

### ToggleRow (interruptor em linha)
24 telas.
  - `src/pages/Administrativo/HistoricoAlteracoes/prototype/ChangeHistoryPage.tsx`
  - `src/pages/Administrativo/OrdensCompra/PurchaseOrderFlowSettings.tsx`
  - `src/pages/Administrativo/OrdensCompra/parametrizacoes/ApproverForm.tsx`
  - `src/pages/Administrativo/OrdensCompra/prototype/PhysicalConferenceDialog.tsx`
  - `src/pages/Administrativo/OrdensCompra/prototype/PurchaseOrderStandaloneForm.tsx`
  - `src/pages/Administrativo/Solicitacao/RequestQuotationFormDialog.tsx`
  - `src/pages/BaseRegistrations/AdditionalInfo/prototype/NoteMessageEditFields.tsx`
  - `src/pages/BaseRegistrations/TaxReform/shared/TaxReformRowDialog.tsx`
  - `src/pages/CadastrosBase/Categorias/prototype/CategoriaDetail.tsx`
  - `src/pages/CadastrosBase/CentroCusto/prototype/CentroCustoDetail.tsx`
  - `src/pages/CadastrosBase/Emissores/prototype/EmissorDetail.tsx`
  - `src/pages/CadastrosBase/Emissores/prototype/IssuerEditFields.tsx`
  - `src/pages/CadastrosBase/Fornecedores/prototype/SupplierRecordSections.tsx`
  - `src/pages/CadastrosBase/OperacoesFiscais/CreateOrUpdateOperacao.tsx`
  - `src/pages/CadastrosBase/OperacoesFiscais/prototype/OperationTypeFormFields.tsx`
  - `src/pages/CadastrosBase/Perfil/prototype/ProfileCompareDialog.tsx`
  - `src/pages/CadastrosBase/Perfil/prototype/ProfileDetailPage.tsx`
  - `src/pages/CadastrosBase/Pessoas/steps/StepCliente.tsx`
  - `src/pages/CadastrosBase/PlanAccount/CreateOrUpdatePlanAccount.tsx`
  - `src/pages/CadastrosBase/Produtos/Catalogo/prototype/ProductRecordSections.tsx`
  - `src/pages/CadastrosBase/Safra/CreateOrUpdateSafra.tsx`
  - `src/pages/CadastrosBase/TiposServico/CreateOrUpdateTipoServico.tsx`
  - `src/pages/CadastrosBase/Usuarios/CreateOrUpdateUsuario.tsx`
  - `src/pages/Public/RequestQuotation/RequestQuotationPublicForm.tsx`

### ToggleCard (cartão liga/desliga)
4 telas.
  - `src/pages/CadastrosBase/Emissores/prototype/implantacao/AccountantStep.tsx`
  - `src/pages/CadastrosBase/Emissores/prototype/implantacao/ActivitiesStep.tsx`
  - `src/pages/CadastrosBase/Emissores/prototype/implantacao/IssuerStep.tsx`
  - `src/pages/CadastrosBase/Pessoas/steps/StepDadosBasicos.tsx`

### RepeaterList (lista repetível)
12 telas.
  - `src/pages/Administrativo/Cotacoes/prototype/QuotationNewForm.tsx`
  - `src/pages/Administrativo/OrdensCompra/parametrizacoes/QuoteBandsSettings.tsx`
  - `src/pages/Administrativo/OrdensCompra/prototype/CostApportionmentPanel.tsx`
  - `src/pages/Administrativo/OrdensCompra/prototype/PurchaseOrderStandaloneForm.tsx`
  - `src/pages/CadastrosBase/Categorias/prototype/DefaultSplitTab.tsx`
  - `src/pages/CadastrosBase/CentroCusto/prototype/CentroCustoDetail.tsx`
  - `src/pages/CadastrosBase/Fornecedores/prototype/SupplierRecordSections.tsx`
  - `src/pages/CadastrosBase/Pessoas/steps/StepCliente.tsx`
  - `src/pages/CadastrosBase/Pessoas/steps/StepFornecedor.tsx`
  - `src/pages/CadastrosBase/Pessoas/steps/StepProprietario.tsx`
  - `src/pages/CadastrosBase/Produtos/Catalogo/prototype/ProductRecordSections.tsx`
  - `src/pages/Fiscal/Dfe/prototype/ReceivedDocumentsDialogs.tsx`

### StepBody/StepHeader/StepFooter (wizard)
8 telas.
  - `src/pages/CadastrosBase/Emissores/prototype/implantacao/FiscalSetupWizard.tsx`
  - `src/pages/CadastrosBase/Pessoas/steps/StepCliente.tsx`
  - `src/pages/CadastrosBase/Pessoas/steps/StepEndereco.tsx`
  - `src/pages/CadastrosBase/Pessoas/steps/StepFornecedor.tsx`
  - `src/pages/CadastrosBase/Pessoas/steps/StepFuncionario.tsx`
  - `src/pages/CadastrosBase/Pessoas/steps/StepProprietario.tsx`
  - `src/pages/CadastrosBase/Pessoas/steps/StepUsuario.tsx`
  - `src/pages/Planos/Contratacao/RequestResult.tsx`

### ImageUpload com editor de imagem
1 telas.
  - `src/pages/CadastrosBase/Fazendas/steps/StepIdentificacao.tsx`

### SimpleTable (tabela simples do kit)
69 telas.
  - `src/pages/Administrativo/Cotacoes/prototype/FinishQuotationDialog.tsx`
  - `src/pages/Administrativo/Cotacoes/prototype/QuotationApprovalPanel.tsx`
  - `src/pages/Administrativo/Cotacoes/prototype/QuotationEntityDetail.tsx`
  - `src/pages/Administrativo/Cotacoes/prototype/QuotationEntityList.tsx`
  - `src/pages/Administrativo/Cotacoes/prototype/QuotationProposalsOverview.tsx`
  - `src/pages/Administrativo/HistoricoAlteracoes/prototype/ChangeHistoryPage.tsx`
  - `src/pages/Administrativo/OrdensCompra/PurchaseOrderFlowSettings.tsx`
  - `src/pages/Administrativo/OrdensCompra/parametrizacoes/ApprovalRoundPanel.tsx`
  - `src/pages/Administrativo/OrdensCompra/parametrizacoes/ApprovalRuleLevels.tsx`
  - `src/pages/Administrativo/OrdensCompra/parametrizacoes/ApproversList.tsx`
  - `src/pages/Administrativo/OrdensCompra/prototype/CostApportionmentPanel.tsx`
  - `src/pages/Administrativo/OrdensCompra/prototype/LinkInvoiceDialog.tsx`
  - `src/pages/Administrativo/OrdensCompra/prototype/PhysicalConferenceDialog.tsx`
  - `src/pages/Administrativo/OrdensCompra/prototype/PurchaseOrderEntityDetail.tsx`
  - `src/pages/Administrativo/OrdensCompra/prototype/PurchaseOrderEntityList.tsx`
  - `src/pages/Administrativo/Solicitacao/RequestAttachmentRow.tsx`
  - `src/pages/Administrativo/Solicitacao/RequestItemRow.tsx`
  - `src/pages/Administrativo/Solicitacao/RequestPurchaseViewSections.tsx`
  - `src/pages/Administrativo/Solicitacao/RequestQuotationItemsPanel.tsx`
  - `src/pages/Administrativo/Solicitacao/RequestQuotationTab.tsx`
  - `src/pages/Administrativo/Solicitacao/prototype/AcceptAndQuoteDialog.tsx`
  - `src/pages/Administrativo/Solicitacao/prototype/AcceptBySupplierPanel.tsx`
  - `src/pages/Administrativo/Solicitacao/prototype/PrototypeApprovalsTable.tsx`
  - `src/pages/Administrativo/Solicitacao/prototype/PrototypeFinancePanels.tsx`
  - `src/pages/Administrativo/Solicitacao/prototype/PrototypeItemsTable.tsx`
  - `src/pages/Administrativo/Solicitacao/prototype/QuotationMapDialog.tsx`
  - `src/pages/Administrativo/Solicitacao/prototype/QuotationSendDialog.tsx`
  - `src/pages/BaseRegistrations/GoodsOrigins/index.tsx`
  - `src/pages/BaseRegistrations/TaxReform/choice/OperationRulesBlock.tsx`
  - `src/pages/BaseRegistrations/TaxReform/classes/ClassLinkedCsts.tsx`
  - `src/pages/BaseRegistrations/TaxReform/shared/TaxReformDialogs.tsx`
  - `src/pages/BaseRegistrations/TaxReform/shared/TaxReformListPanel.tsx`
  - `src/pages/CadastrosBase/Categorias/prototype/CategoriaDetail.tsx`
  - `src/pages/CadastrosBase/Categorias/prototype/DefaultSplitTab.tsx`
  - `src/pages/CadastrosBase/CentroCusto/prototype/CentroCustoDetail.tsx`
  - `src/pages/CadastrosBase/Emissores/prototype/EmissorDetail.tsx`
  - `src/pages/CadastrosBase/Emissores/prototype/IssuerEditFields.tsx`
  - `src/pages/CadastrosBase/Fornecedores/prototype/FornecedoresList.tsx`
  - `src/pages/CadastrosBase/Fornecedores/prototype/SupplierRecordSections.tsx`
  - `src/pages/CadastrosBase/OperacoesFiscais/prototype/OperacoesIntentList.tsx`
  - `src/pages/CadastrosBase/OperacoesFiscais/prototype/OperationCompareDialog.tsx`
  - `src/pages/CadastrosBase/OperacoesFiscais/prototype/OperationTypeCompareDialog.tsx`
  - `src/pages/CadastrosBase/OperacoesFiscais/prototype/OperationTypeRelated.tsx`
  - `src/pages/CadastrosBase/Perfil/prototype/ProfileCompareDialog.tsx`
  - `src/pages/CadastrosBase/Perfil/prototype/ProfileDetailPage.tsx`
  - `src/pages/CadastrosBase/Perfil/prototype/ProfilesListPage.tsx`
  - `src/pages/CadastrosBase/PlanAccount/prototype/AccountImportDialog.tsx`
  - `src/pages/CadastrosBase/PlanAccount/prototype/PlanoContaDetail.tsx`
  - `src/pages/CadastrosBase/PlanAccount/prototype/accountView.tsx`
  - `src/pages/CadastrosBase/Produtos/Catalogo/prototype/ProductRecordSections.tsx`
  - `src/pages/CadastrosBase/Produtos/Catalogo/prototype/productFiscalView.tsx`
  - `src/pages/Configuracoes/CatalogoPlanoContas/prototype/CatalogoPlanoContas.tsx`
  - `src/pages/Financeiro/ContasAPagar/prototype/PayablePrototypeDetail.tsx`
  - `src/pages/Fiscal/Devolucao/prototype/ReturnFromDocumentPage.tsx`
  - `src/pages/Fiscal/Dfe/prototype/ReceivedDocumentsList.tsx`
  - `src/pages/Fiscal/EntregaFutura/prototype/FutureDeliveryPage.tsx`
  - `src/pages/Fiscal/NfeEmitidas/prototype/IssuerNumberingVoids.tsx`
  - `src/pages/Fiscal/NfeEmitidas/prototype/NfeFinancialSection.tsx`
  - `src/pages/Fiscal/NfeEmitidas/prototype/NfeItemFiscalDialog.tsx`
  - `src/pages/Fiscal/NfeEmitidas/prototype/NfeItemIbsCbsSection.tsx`
  - … (+9; use `git grep -l "from '@/components/ui/SimpleTable'" src/pages`)

## 5. Commits (ordem cronológica)
- b283ab7 chore(ux): bypass de login so-dev (flag VITE_DEV_AUTH_BYPASS) e docs/ux
- d6eae93 docs(ux): documentacao por funcionalidade (1 arquivo por funcionalidade) e correcao do .gitignore
- 8f05e4b docs(ux): mapa de alinhamento do front ao design system oficial
- 1172e24 feat(dev): mocks de dev (axios adapter), dados de referencia do dump e fallback navegavel
- 6ade4df style(theme): onda 1 do alinhamento ao DS (cor primaria, escala de fontes, botao, input, feedback, scrollbar, sombra de card)
- 7335903 feat(ui): porta Steps, StepHeader e StepFooter ao visual do DS e remove copias locais; corrige borda do botao secundario; reverte escala de fontes
- b355369 feat(ui): porta Pagination, Modal/ConfirmDialog, Breadcrumb, Switch e Badge ao visual do DS; botao destructive conforme DS
- a290042 feat(ui): HugeIcons (registry e Icon do DS) nos dois niveis de menu, Header e Home; converte arvore de navegacao de Lucide para papeis do DS
- 8d8d545 feat(ui): menu fiel ao DS - logo CERNE horizontal na sidebar aberta, sem titulo do modulo no 2o nivel e rotulos de grupo em 11px
- e501b22 feat(dev): API local de dev (somente leitura) sobre PostgreSQL restaurado do dump, com recursos de fazendas, pessoas, catalogos, financeiro e produtos
- 391f52e docs(ux): proposta de UX da conciliacao OFX com prototipo interativo
- 1becc2c feat(ofx): conciliacao fase 1 - workspace mestre-detalhe, abas, resumo em R$ e confirmar sugestoes, com componentes do kit
- 504c9a5 feat(ofx): conciliacao fase 2 - painel inline Vincular/Criar/Transferencia, rateio com saldo ao vivo e Desfazer
- e07f293 docs(ofx): corrige comentario de cabecalho da tela de conciliacao
- 0dd5a78 feat(ofx): conciliacao fase 3 - candidatos com score e motivos, confirmacao por linha e em lote com Desfazer (backend simulado na API de dev)
- faf8078 fix(ui): corrige tipos de Button (variantes do recipe), Pagination e botoes as=button do kit
- b9d77e3 feat(ofx): conciliacao com 2 abas (Pendentes/Conciliadas) e filtro Todas/Prontas/A revisar
- e33ad23 feat(planos): pagina Contratar ou alterar plano no modelo do simulador da Eveo, com dados reais do catalogo e regra de preco testada
- c882b7e feat(login): carrossel, videos e marca do design system; SSO desabilitado ate existir integracao
- 358d0e6 refactor(ui): tokeniza cores do painel de resumo e do valor adicional; registra auditoria das leis do DS
- 2a1a04e feat(ui): onda 3 parcial - PageHeader do DS em 169 telas e cabecalho de tabela em caixa-alta
- 35a4178 feat(ui): onda 3 - FilterButton, cabecalho do FilterSide e menu de acoes no padrao do DS; corrige rodape do drawer de filtros
- c75bdbf feat(ui): onda 4 - ListToolbar com busca inline nas listagens de cadastros simples
- 16646b1 feat(ui): onda 4 - Cancelar secundario nos formularios e titulo do FormContainer no padrao do DS
- 379c639 feat(ui): onda 5 - wizard de Fazendas com titulos do DS e campos de formulario no padrao do DS (16px, 1.5px, fundo neutro)
- ff9f131 feat(ui): seletores (Select e react-select) no estilo de campo do DS
- 0ccb139 feat(ui): onda 5 - wizard de Pessoas com grade de Dados Basicos e cartoes de papel (ToggleCard) do DS
- eea5f22 feat(planos): simulador por faixa de tamanho, IA, GB Consult e visao Resumo dos planos conforme o documento de precificacao
- 6463d33 feat(ui): onda 5 - etapas de papel de Pessoas com StepBody, ToggleRow e RepeaterList do DS
- bf92ba1 fix(ui): tokens de tema para titulo forte e selecionado suave (escuro), Icon tolerante a papel desconhecido; registra revisao das ondas 3 a 5
- 210ed7f feat(ui): ListToolbar com busca inline em 26 listagens de Cadastros Base
- 6bf7e25 feat(ui): ListToolbar com busca inline em mais 45 listagens (BaseRegistrations, Administrativo, Operacional, Financeiro, Fiscal)
- 86d69c8 docs(ux): pedido ao backend - parametro search em 60 listagens, com endpoint e tela
- 2a1054f feat(ui): busca inline em Usuarios e Equipes; corrige classificacao no pedido ao backend
- cd40283 feat(ui): onda 5 - formulario de Produtos em etapas (Steps, StepHeader, FormSection e StepFooter) como no DS
- 0f48ea1 feat(ui): Produtos - secoes FormSection nas etapas Estoque/Financeiro e Fiscal
- 792981f fix(ui): tokens para rgba/px soltos, textos fixos em i18n e contraste do tema escuro auditado em 20+ telas
- 9545f74 feat(ui): onda 5 - formulario de Safras em 2 etapas (Dados Gerais e Semanas) como no DS
- 43b2f21 feat(ui): onda 5 - formulario de Usuarios com secoes FormSection e ToggleRow como no DS
- a7cfb14 feat(dev-api): safras (com semanas), usuarios e perfis com escrita em memoria e multipart na API local de dev; validado salvar/editar/excluir
- df0d254 feat(ui): onda 5 - formulario de Plano de Contas com FormSection, ToggleRow e descricao em 2 colunas; previa de codigo na API de dev
- 35e5d9e feat(dev-api): escrita simulada em memoria para bancos, plano de contas e embalagens (/product-packages, /measurements/options); validado salvar e editar
- ffe55ee feat(ui): onda 5 - formulario de Centro de Custo com FormSection na ordem do DS; escrita simulada de centros de custo na API de dev
- 6bf7196 fix(ui): foco dos campos (token focusGlow, contorno verde) e reticencias da paginacao no tema escuro; ToggleRow no Perfil; papel Gestor_Plataf no bypass de dev
- 1d55972 feat(ui): modal Editar imagem (escala, girar, procurar) para o logo da fazenda; papel de dev configuravel (Administrador por padrao) para o botao Novo de Fazendas
- c07bbb4 feat(ui): menu Cadastros Base sem o submenu Produtos; itens internos passam a ser diretos em Estrutura
- 90c0f48 fix(ui): tipografia e espacamento do menu iguais ao DS (13px, passo 36px), breadcrumb 13px, altura unica busca/filtros e novo visual do ImageUpload (dropzone tracejado e cartao de visualizacao)
- 5f86cf0 fix(ui): fonte raiz fixa em 16px como no DS (antes 14/15/16px por largura)
- e64515e feat(ui): contratacao de planos conforme documento da gestao - GIA por janela de mensagens, grupo GIA no pior caso, modulos novos, layout do print; Fazer upgrade do perfil leva a contratacao
- 2ed5b7e fix(ui): contratacao sem entalhe nos cartoes, abas no cabecalho, aviso no rodape, regua com valores acima e modulos com icones e selos de valor
- a6d189f fix(ui): modulo que puxa o plano para cima pode ser desmarcado e volta ao plano anterior
- b7fffd7 feat(dev): mock sintetico global (schemas extraidos dos tipos dos servicos) e guia para IA (CLAUDE.md, PORTING.md, mapa de mudancas gerado, tag ux-baseline)
- 0d76171 feat(ui): situacao em tag (StatusTag) no lugar de bolinha e legenda em todas as listagens; mock sintetico com delete/status; packageManager yarn 1 para o build
- ed8079d fix(build): aumenta heap do Node no tsc e no vite build (OOM no deploy)
- 6422993 fix(dev): mock sintetico reconhece datas dt_*, evita arrays com null em tipos recursivos e registra rotas sem cobertura
- 791b822 fix(ui): cabecalhos do configurador com a mesma altura e faixa dos passos em largura total; acessos com regua e quantidade na horizontal; wrangler.jsonc para o deploy
- 61c349b feat(onboarding): fluxo Criar conta (plano, conta, pagamento simulado, contratante, pronto); passos do configurador nas extremidades
- 29e44c5 fix(onboarding): PF/PJ deduzido do documento (sem seletor); celular obrigatorio e antes do telefone
- dbbc3ad feat(contratacao): faixa mista (agricultura + pecuaria), acessos 5/10/20 com extra R$ 25 e resumo do pedido do onboarding com grupos recolhiveis
- d1e08db feat(contratacao): faixa mista com uma regua unica (cabecas e hectares na mesma escala M1 a M5)
- de7d1b5 feat(contratacao): piso de acessos por plano, cobranca a direita, resumo enxuto (modulos/consult so quando houver, sem GIA), regua mista em 2 linhas, botao Continuar
- 3fb2a50 feat(contratacao): GIA conforme documento atualizado (suporte e consulta em todos os planos, 137 msg/dia por pessoa, R$ 0,00146 por mensagem)
- 6e9cf2d feat(ui): tela de erro por status HTTP (design 404 do Figma) com exemplos das faixas 4xx e 5xx em /erro/:code e /erros
- 7ba4aff feat(onboarding): checkout sem validacao e etapas livres, celebracao de pagamento em tela cheia, entrada automatica e tutorial guiado (driver.js) com Primeiros passos para contas vindas do Criar conta
- cbc367b fix(tour): balao acompanha cada etapa do assistente de fazenda (showWhen/advanceWhen) e nao bloqueia o preenchimento
- 09c9877 feat(tour): botao Pausar nos passos de preenchimento, barra de tutorial pausado e retomada na etapa certa
- 0e8b939 feat(tour): foco no formulario, botao Continuar no balao e Pular tutorial fixo no canto inferior esquerdo
- 9671054 fix(tour): barrinha de tutorial pausado no canto superior direito, cobrindo o X de fechar do formulario
- c455ebb fix(ui): rodape do assistente de fazenda volta a ocupar toda a largura (contador a esquerda, botoes a direita)
- c379b48 feat(tour): barrinha de pausa vira balao apontando para o icone de ajuda e cobre o X do formulario
- 0e32c3b feat(os): central da nova ordem de servico e grupo proprio de apontamento
- 521ead7 feat(os): fim da ordem de servico; apontamento e ordem de compra no lugar
- f9e02ae docs(ux): tipo de servico no apontamento e operacao obrigatoria na ordem de compra
- ce57040 docs(ux): mapa de impacto da ordem de compra unica e dos tipos de servico
- 3f2b0db feat(ui): central de agrupador com cards e descricao das funcionalidades
- ea4dc50 feat(suprimentos): tela unica de ordens de compra com as listas em abas
- aaff7d0 Merge pull request #1 from meirelesarthur/feat/nova-ordem-servico-apontamento
- b4c3c09 fix(deploy): modo demo sem backend no build de revisao (login dava 405)
- fb9b2f0 feat(suprimentos): ordem de compra mais limpa e cotacoes em comparativo
- 8b172b4 fix(ui): formulario nao alarga com conteudo largo e upload compacto
- c07d122 feat(suprimentos): itens, anexos e historico da ordem de compra em tabela
- 0ab63c3 feat(ui): historico da ordem de compra em linha do tempo
- efa2b97 feat(suprimentos): dados gerais fixos e acoes da ordem de compra no rodape
- 0b54da2 feat(ui): icone de configurar colunas em todas as listas
- 6de6146 feat(suprimentos): visualizacao da ordem de compra mais compacta
- 8e0985a feat(suprimentos): central de ordens de compra com seletor de visao
- fee7831 feat(suprimentos): clique na linha abre a visualizacao da ordem de compra
- f284445 docs(ux): mapa da ordem de compra atualizado e mapa de mudancas regenerado
- 304a251 docs(ux): hash dos commits no historico da ordem de compra
- 03a6adf feat(ui): StepTrack no kit para etapas de um processo
- 0128201 feat(dev-api): dados de demonstracao da ordem de compra para o prototipo
- e7448fe feat(suprimentos): prototipo visual da ordem de compra para apresentacao
- 160069c docs(ux): prototipo da ordem de compra documentado e mapa regenerado
- a3905cc feat(ordem-compra): oculta etapas que o perfil do fluxo nao tem
- d7b6b7e fix(ui): centrais com a mesma moldura das demais telas
- 52c98da fix(ui): linha emergencial de suprimentos em tom pastel
- 9b70d01 feat(ordem-compra): limite diario e transacoes por dia na aprovacao automatica
- ebd0373 feat(ui): favicon e manifesto com o simbolo do CERNE
- 9df55f8 feat(ordem-compra): 4 categorias e 2 marcacoes no lugar dos 11 tipos
- 2920f89 fix(suprimentos): solicitacao de compra volta a se chamar solicitacao
- d62b262 feat(suprimentos): regra de gerar ordens por fornecedor a partir da solicitacao
- 9c216de feat(suprimentos): solicitacao gera ordens de compra por fornecedor
- 4aabe89 fix(suprimentos): previsao de entrega por ordem e quantidade inteira nos dialogos
- 618ec24 fix(suprimentos): total da solicitacao na tabela de itens
- c77ee03 feat(suprimentos): tela propria da ordem de compra (lista e detalhe)
- 5ead0e6 fix(suprimentos): ordem de compra le o envelope da api e 0012 ja com sua ordem
- 1ed4512 feat(suprimentos): entrega, pagamento, notas e recebimento vao para a ordem de compra
- e3aa804 feat(suprimentos): ordem de compra avulsa criada pela tela
- 446d425 feat(suprimentos): entrega e pagamento na ordem avulsa e trilha do topo correta
- d6d4285 Merge pull request #2 from meirelesarthur/feat/categorias-ordem-compra
- 91bd88c docs(ux): solicitacao x ordem de compra, apontamento e central atualizados pela lei 6
- 38f101a feat(ordem-compra): aprovacao automatica por valor, prazo e contagem; operacao e da ordem
- 7e5d441 Merge pull request #3 from meirelesarthur/docs/solicitacao-ordem-de-compra
- cb057ae feat(suprimentos): etapas da solicitacao terminam na ordem, ciencia no completo, mapa de cotacoes em pop-up
- fab09ae feat(ui): repagina o formulario publico de cotacao do fornecedor
- 946814c feat(ui): cotacao publica com itens em tabela editavel na linha e logo oficial
- 6ad7754 feat(ui): cotacao publica com qtde ofertada editavel, condicoes em tabela e uma so rolagem
- 41af7ff feat(ui): cotacao publica com sem estoque por item e previsao de entrega; mapa e aba de cotacoes mostram sem estoque
- 250c2a5 feat(ui): telas Tipos de servico (parametrizacao) e Servicos no prototipo, com mocks, menu e doc
- c8f4311 fix(ui): cotacao publica sem tag ao marcar sem estoque; observacao abaixo do produto com mais espaco
- 73e8088 fix(ui): menu Agricolas mantem Operacoes junto de Tipos de servico e Servicos
- 3ac7720 docs(ux): Operacao continua existindo ao lado de Tipos de servico
- fd7d287 feat(ui): observacao do comprador vira barra discreta no topo da cotacao publica, com Entendi e fechar
- 8ddebc2 fix(ui): cotacao publica com card mais largo, menos margens e observacao do item de volta na linha
- a4febd4 feat(ui): quantidades da cotacao publica com 4 casas decimais, como o valor unitario
- f895e11 fix(ui): cotacao publica com responsavel/validade/previsao em 3 colunas e barra de envio alinhada ao card
- 19bb74d Merge remote-tracking branch 'origin/main' into feat/etapas-e-mapa-cotacao
- 1a46c83 feat(ui): cotacao publica com juros opcional por condicao de pagamento
- b8c3435 fix(ui): tela unica de Solicitacoes de compra deixa de se chamar Ordens de compra
- 694ba87 feat(ui): botao de copiar o link publico da cotacao por fornecedor
- 36d29f1 feat(ui): cadastros de Operacoes e Tipos de operacao e plano em ondas de Suprimentos
- 56bef00 feat(suprimentos): onda 1 remove SLA, marcacao e categorias da tela fluxo no prototipo
- 5563339 feat(suprimentos): onda 2 poe a operacao na ordem de compra e produto ou servico na solicitacao
- 52b73aa feat(suprimentos): onda 3 envia a cotacao por fornecedor e poe senha no link publico
- 35080fd feat(suprimentos): onda 4 cria a cotacao como tela propria e gera as ordens pela cotacao
- 0352b8c feat(suprimentos): onda 5 ordem de compra com origem, bonificacao, parcelas em tabela e recebimento parcial
- fb76fc1 feat(suprimentos): onda 6 parametrizacoes de compra ligadas na cotacao
- aed89ff docs(ux): mapa de mudancas regenerado com as ondas de suprimentos
- b2a714b fix(suprimentos): lista de cotacoes sem quebra no codigo e operacao em ate duas linhas
- d635e23 docs(ux): levantamento de autorizadores, encarregado e ciencia e proposta de fusao com as alcadas
- 31ac2a4 docs(ux): decisoes do dono sobre a fusao de autorizadores com as alcadas
- edac4b6 fix(suprimentos): mapa de cotacoes com produto fixo, fornecedores rolando e sem etiquetas
- a01f938 feat(suprimentos): funde autorizadores nas parametrizacoes com aprovadores e dupla aprovacao pelo encarregado
- 1a0ba0c feat(suprimentos): tipos de servico e servicos alinhados ao oficial e apontamento com service_type_uuid
- 2b40582 docs(ux): levantamento do oficial desde a ux-baseline e proposta de sincronizacao
- 2de0d1b feat(suprimentos): ordem avulsa com alcada, natureza de operacao vira operacoes e reembolso/adiantamento/despesa fixa fora da solicitacao
- ffe7c8a feat(suprimentos): niveis da alcada como cadastro e tabela, com juncao de valor repetido e avisos na linha
- 01d0fbd merge: tipos de servico e servicos alinhados ao oficial na branch suprimentos
- 914be5b docs(ux): faixa de 1 aprovacao com hierarquia confirmada pelo dono
- 62bbf45 feat(suprimentos): solicitacao, cotacao e ordem como etapas de um objeto unico e operacao como tipo da solicitacao
- 5de57b4 docs(ux): mapa de mudancas regenerado com objeto unico, alcadas em tabela e tipos de servico
- c6a0c73 feat(suprimentos): tipos de operacao fixos, operacao a partir de modelo, uso da compra e categoria financeira padrao em operacoes e servicos
- e0cc783 feat(suprimentos): rateio do custo na ordem, vincular nota com casamento item a item e conferencia fisica
- 8dc1f96 docs(ux): mapa de mudancas regenerado com as levas fiscais de suprimentos
- 637df9c docs(ux): referencias da especificacao 22 trocadas pela ESP-08 da versao 1.6 fiscal
- 44953aa docs(ux): lei 6 do doc por funcionalidade, docs reestruturados, ToggleRow com conteudo a direita e tokens de tema (resgate da outra sessao)
- 54c2d8e docs(ux): regra de alta fidelidade sem textos explicativos na tela, so hint
- 809bac8 docs(ux): fila de producao fiscal em ondas F1 a F10 para o prototipo
- 0846da2 fix(ux): textos explicativos saem da tela (alta fidelidade) e explicacoes viram hint (HintIcon no kit)
- bf683f9 feat(fiscal): onda F1 - kit fiscal, catalogos, registro de alteracoes, glossario, perfis de demonstracao e busca de itens pelo tipo de produto
- 88b9a31 feat(fiscal): onda F2 - estrutura gerencial com categorias financeiras, centros de custo e rateio unico (C-18) nas telas de compra e financeiras
- 16d8c9f feat(fiscal): onda F3 - plano de contas do contratante e catalogo da plataforma
- f46140a docs(ux): regenera o mapa de mudancas com a onda F3
- bafcabd feat(fiscal): onda F4 - etapa fiscal do produto e emissores NFe com ativacao de producao por emissor e faixa de homologacao (C-09)
- 368e0f1 docs(ux): regenera o mapa de mudancas com a onda F4
- f97472d feat(fiscal): onda F5 - operacoes completas, mensagens da nota, excecoes fiscais e pacote padrao
- 560f447 docs(ux): regenera o mapa de mudancas com a onda F5
- d6c3778 feat(fiscal): onda F6 - emissao de NF-e, eventos e inutilizacao no prototipo fiscal
- 0e529b6 docs(ux): regenera o mapa de mudancas com a onda F6
- 9254361 feat(fiscal): onda F7a - documentos recebidos e nota de entrada por conferencia
- 3956896 docs(ux): regenera o mapa de mudancas com a onda F7a
- 87adc0a feat(fiscal): onda F7b - contas a pagar por titulo, gerar financeiro, custo no consumo na requisicao e operacao por linha na ordem da cotacao
- 6d99e61 docs(ux): regenera o mapa de mudancas com a onda F7b
- 5bdfa2a feat(fiscal): onda F8 - devolucao a partir do documento e saldo de entrega futura
- 3d91827 docs(ux): regenera o mapa de mudancas com a onda F8
- 8a6a64f feat(fiscal): onda F9 - assistente de implantacao fiscal e checklist da configuracao
- c7ae726 docs(ux): regenera o mapa de mudancas com a onda F9
- 7dad959 feat(fiscal): onda F10 - historico de alteracoes, perfis por funcao, parametrizacoes com vigencia e simulador, avisos do sino
- 4dafd62 docs(ux): regenera o mapa de mudancas com a onda F10
- 7a4a9c6 fix(fiscal): corrige telas estreitas, tutorial, envio de XML, fila de aprovacao e comparacao de perfis (rodada final)
- dda3d2f docs(ux): regenera o mapa de mudancas com a rodada final fiscal
- 8dd559a fix(ux): termo fornecedor na entrega futura
- e569958 feat(dev-api): dados ficticios realistas no mock sintetico
- 2576705 Merge pull request #4 from meirelesarthur/fiscal
- a367faf feat(fiscal): dfe recebidas sem ct-e e com filtro por emissor
- 0991934 feat(fiscal): tipos de operacao com modelos do padrao cerne
- d48b5d1 feat(fiscal): aplica as respostas das presuncoes e o tipo de produto pelo grupo
- 55e6182 docs(ux): regenera o mapa de mudancas com a FieldNote
- f24311b Merge pull request #5 from meirelesarthur/fiscal
- eb6e09e feat(ui): agrupador Suprimentos passa a se chamar Compras
- 0129f21 feat(fiscal): checklist da configuracao fiscal em leitura facil
- 88c61af docs(ux): regenera o mapa de mudancas com o SetupChecklist
- af51287 Merge pull request #6 from meirelesarthur/fiscal
- 5e267fe feat(compras): faixas contiguas a partir do centavo seguinte e reorganizadas pelo valor
- 1225008 feat(fiscal): ultima alteracao nas listas de tipos de operacao e operacoes
- 092b2f6 docs(ux): regenera o mapa de mudancas com o LastChange
- 95d3032 Merge pull request #7 from meirelesarthur/fiscal
- 098e66d feat(ui): visualizacao do apontamento com inputs e variacao pelo tipo de servico
- 2f88917 feat(ui): execucao do app e validacao do apontamento no prototipo
- e5ff9f0 Merge pull request #8 from meirelesarthur/feat/visualizacao-apontamento
- e90ef09 feat(ui): cabecalho fixo e abas com contador de erros para fichas
- c1fa8e0 feat(produtos): regras puras da ficha e tributacao padrao do grupo
- 853bf6f feat(dev-api): grupos-padrao, tributacao no grupo e 38 produtos de fazenda
- 705f245 feat(grupos): tributacao padrao na ficha do grupo
- 76c56c1 feat(produtos): ficha com abas no lugar das etapas e do detalhe longo (D-50 a D-52)
- 2a669c0 docs(ux): resumo para o dev da ficha de produto com abas
- 17b8637 Merge da main (apontamento) no produto-abas: doc do kit com os dois lados e mapa regenerado
- 1289384 Merge pull request #9 from meirelesarthur/produto-abas
- c03764d feat(produtos): abas da ficha conforme o tipo do produto e aba fiscal mais curta
- b67573e feat(produtos): criar produto pela nota de entrada com a mesma ficha em abas, sem etapas
- 003fe1d Merge pull request #10 from meirelesarthur/produto-abas
- e96d666 feat(dev-api): apontamentos de demonstracao sem aba vazia e teste que garante a regra
- 389d298 feat(produtos): editar pelo modal em abas, imobilizado sem lote e nenhuma aba vazia nos exemplos
- 65fd6be feat(ui): visualizacao do apontamento esconde aba opcional sem lancamento
- d356187 feat(ui): simulador de aprovacao vira botao com painel lateral nas alcadas e no fluxo de compra
- 9b145db fix(ui): cabecalho de ficha deixa de ficar fixo ao rolar
- a66e6c8 feat(fiscal): fichas com cabecalho e abas, vazios guiados e decisoes de 07/12 no prototipo fiscal
- 1e10c0b Merge da main no apontamento-mocks: mapa de mudancas regenerado
- 21ef5f3 Merge pull request #11 from meirelesarthur/produto-abas
- 01ef6ee Merge da main (PR 11) no apontamento-mocks: mapa de mudancas regenerado
- 358fe12 Merge pull request #12 from meirelesarthur/apontamento-mocks
- d42b73b feat(ui): rodapes com botoes a direita por importancia, icones por acao e etapas no StepFooter
- 46eb080 feat(compras): cotacao aprovada por proposta e perfil simples agrupado por fornecedor
- 6cdf7b5 Merge de cotacao-por-proposta no rodape-botoes: mapa de mudancas regenerado
- c2de06e feat(onboarding): checkout e Criar conta do front oficial trazidos para o revisado
- 609efa6 feat(ui): icones por palavra de acao, rodapes de cotacao e solicitacao e rodape de dialogo a direita
- 60948cb feat(compras): cadastro unico de fornecedores e produtos no simulador e ficha do fornecedor em abas
- 99a5521 feat(onboarding): plano claro e modulos como sugestao no Criar conta
- 370824b Merge de cotacao-por-proposta (fornecedores) no rodape-botoes: mapa de mudancas regenerado
- 726e03a Merge pull request #14 from meirelesarthur/rodape-botoes
- 6f957e0 Merge da main no checkout: tela de contratacao do checkout mantida e mapa de mudancas regenerado
- b20e861 Merge pull request #15 from meirelesarthur/checkout
- 2883664 feat(ui): filtros rapidos na linha da busca em cotacoes e ordens de compra
- 982645d Merge pull request #16 from meirelesarthur/filtros-na-linha-da-busca
- cfde825 fix(ui): aba ativa da ficha vazada sobre o conteudo, sem linha extra
- 17dfc45 feat(onboarding): etapa Plano do Criar conta sem as faixas de cabecalho
- a479b95 feat(ui): cabecalho de ficha em uma linha com resumo separado por divisorias
- 34a6e7a feat(produtos): embalagens com campos acima e tabela, situacao na linha e aba fiscal compacta
- a448e86 feat(onboarding): resumo com o que a pessoa escolheu, uma linha por escolha
- 297ec03 feat(ui): acoes das fichas no rodape, completude em frase ao lado do titulo e tipo sem etiqueta repetida no cabecalho
- 39fa56f Merge pull request #18 from meirelesarthur/produto-ajustes-visuais
- 6b11153 feat(compras): fluxo de compra clicavel para escolher o perfil e caixas cinza no fluxo e na aprovacao
- fee2c6e Merge da main no checkout: mapa de mudancas regenerado com as duas branches
- 4e60ad3 Merge pull request #17 from meirelesarthur/checkout
- ecebceb Merge da main no fluxo-compra-visual: mapa de mudancas regenerado
- a2909db Merge pull request #19 from meirelesarthur/fluxo-compra-visual
- bcbf594 feat(compras): resultado do simulador de aprovacao na caixa cinza com cartoes brancos
- b018e79 feat(onboarding): um botao so com modulos obrigatorios, resumo com o que vem no plano, Conta com uma senha e Contratante com menos digitacao
- dac083e feat(ui): ficha do aprovador com fazendas e encarregados em dois paineis lado a lado (SelectionList no kit)
- 60b690d Merge de simulador-caixa-cinza no checkout
- 3a47d09 Merge de feat/aprovador-paineis-lado-a-lado no checkout
- a3d2184 docs(ux): mapa de mudancas regenerado com checkout, simulador e aprovador
- 65cb83a Merge pull request #20 from meirelesarthur/checkout
- 3019e7a feat(compras): Aceitar e cotar com icone de duplo check e pergunta antes de aceitar
- 74d4923 feat(ui): painel de colunas abre na lateral igual aos Filtros (SidePanel com bodyFlush)
- 87b61e1 feat(compras): faixa de cotacao e alcada sem atalhos e com os dados em campos; sai o aviso de quem nao aprova na fazenda
- 13bf94f feat(compras): itens da cotacao em tabela com edicao na linha e o que esta sendo aprovado com os valores na ciencia e na aprovacao
- c04446c feat(compras): propostas recebidas lado a lado e preco por item enquanto se cota
- aaf9131 Merge remote-tracking branch 'origin/main' into checkout
- 81a5191 feat(ui): menu por processo em 3 niveis (arranjo em menuLayout sobre o catalogo de telas)
- b90a456 docs(ux): mapa de mudancas regenerado com o menu por processo
- 76d74a2 feat(ui): identidade visual por cliente (white-label) em Configuracoes
- b0525d2 feat(ui): nomes de tela curtos no menu e busca global sem acento, plural e ordem, com apelidos
- 2ed0072 docs(ux): mapa de mudancas regenerado com nomes e busca global
- 65662ee fix(ui): descricao do cartao Cotacoes na central de Compras
- 509da1a style(ui): espaco na chave adm-sup-oc das descricoes do menu
- 84d78ca fix(ui): alinha os campos de logo da identidade visual em linhas
- 4ab0b25 feat(ui): icone proprio por tela nas centrais do menu por processo
- a8470d4 docs(ux): mapa de mudancas regenerado com os icones das centrais
- 7551e81 Merge de feat/identidade-visual no menu por processo
- 7880b3a feat(ui): identidade visual no menu por processo, em Empresa e acesso
- da04407 Merge pull request #21 from meirelesarthur/feat/menu-por-processo
- c3ffed8 feat(ui): parametrizacoes de compra dentro do grupo Compras, sob linha-titulo
- fa0eb70 Merge pull request #22 from meirelesarthur/feat/compras-parametrizacoes
- e127a99 feat(ui): marca do parceiro pelo endereco no login e no sistema (white-label, prototipo)
- 151ceed Merge pull request #23 from meirelesarthur/feat/parceiros-por-endereco
- 30a5cf7 feat(ui): grade balanceada nas centrais e linha-titulo do menu sem divisor
- 3c47e02 feat(ui): tira a tela Central do grupo Compras no menu
- 1522c03 fix(auth): link direto abre a tela no deploy de revisao e o login volta para a rota pedida
- eae7b97 Merge pull request #24 from meirelesarthur/fix/demo-link-direto
- ecdacca feat(ui): origem da mercadoria e tabelas da reforma no prototipo fiscal
- 8365af9 feat(ui): tipos de operacao, operacoes e cadastros fiscais com os ajustes de 18 a 21/12
- 651f0e7 feat(ui): orcamento com operacao e tributos, CT-e por operacao de frete e painel IBS/CBS da NF-e
- 8619942 fix(ui): refino visual e coerencia dos mocks das telas fiscais de 18 a 21/12
- 8338c39 fix(ui): listas em 1280px, nome completo no menu, seletor em dialogo e frete de saida
- 85b5281 fix(ui): produto inteiro nos itens do orcamento e responsavel do proprio orcamento na edicao
- b7357c6 Merge da feat/ajustes-fiscais-1812: telas dos ajustes fiscais de 18 a 21/12 no ux-revised
- f7b283e fix(ui): pontos da revisao visual das capturas (notas de tela em dica, rodape, titulos e listas)
