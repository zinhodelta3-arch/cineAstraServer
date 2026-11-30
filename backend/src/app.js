import {createStreamingPhotoModel} from './models/streamingPhotoModel.js';
import {createStreamingPhotoService} from './services/streamingPhotoService.js';
import {createStreamingPhotoController} from './controllers/streamingPhotoController.js';
import {streamingPhotoRoutes} from './routes/streamingPhotoRoutes.js';
import {createDashboardModel} from './models/dashboardModel.js';
import {createDashboardService} from './services/dashboardService.js';
import {createDashboardController} from './controllers/dashboardController.js';
import {dashboardRoutes} from './routes/dashboardRoutes.js';
import {createPromotionalModel} from './models/promotionalModel.js';
import {createPromotionalService} from './services/promotionalService.js';
import {createPromotionalController} from './controllers/promotionalController.js';
import {promotionalRoutes} from './routes/promotionalRoutes.js';
import {experienceRequestRoutes} from './routes/experienceRequestRoutes.js';
import {createExperienceRequestService} from './services/experienceRequestService.js';
import express from 'express';
import {createSnackCatalogModel} from './models/snackCatalogModel.js';
import {createSnackCatalogService} from './services/snackCatalogService.js';
import {createSnackCatalogController} from './controllers/snackCatalogController.js';
import {snackCatalogRoutes} from './routes/snackCatalogRoutes.js';
import {createAdminDirectoryModel} from './models/adminDirectoryModel.js';
import {createAdminDirectoryService} from './services/adminDirectoryService.js';
import {createAdminDirectoryController} from './controllers/adminDirectoryController.js';
import {adminDirectoryRoutes} from './routes/adminDirectoryRoutes.js';
import {createStreamingProgressModel} from './models/streamingProgressModel.js';
import {createStreamingProgressService} from './services/streamingProgressService.js';
import {createStreamingProgressController} from './controllers/streamingProgressController.js';
import {streamingProgressRoutes} from './routes/streamingProgressRoutes.js';
import {createStreamingFavoriteModel} from './models/streamingFavoriteModel.js';
import {createStreamingFavoriteService} from './services/streamingFavoriteService.js';
import {createStreamingFavoriteController} from './controllers/streamingFavoriteController.js';
import {streamingFavoriteRoutes} from './routes/streamingFavoriteRoutes.js';
import {createStreamingProfileModel} from './models/streamingProfileModel.js';
import {createStreamingProfileService} from './services/streamingProfileService.js';
import {createStreamingProfileController} from './controllers/streamingProfileController.js';
import {streamingProfileRoutes} from './routes/streamingProfileRoutes.js';
import cors from 'cors';
import helmet from 'helmet';
import swaggerUi from 'swagger-ui-express';
import { readFileSync } from 'node:fs';
import { ApiError } from './utils/ApiError.js';
import { requestId, deadline } from './middlewares/requestMiddleware.js';
import { logMiddleware } from './middlewares/logMiddleware.js';
import { errorMiddleware } from './middlewares/errorMiddleware.js';
import { createAuthMiddleware } from './middlewares/authMiddleware.js';
import { createLimits } from './middlewares/rateLimitMiddleware.js';
import { createJwt } from './config/jwt.js';
import { createAccessService } from './services/accessService.js';
import { createUserAccessModel } from './models/userAccessModel.js';
import { createHealthService } from './services/healthService.js';
import { createHealthController } from './controllers/healthController.js';
import { infrastructureRoutes } from './routes/infrastructureRoutes.js';
import { unavailableCaptchaProvider } from './providers/captchaProvider.js';
import { unavailableIdentityProviders } from './providers/identityProviders.js';
import { createIdentityModel } from './models/identityModel.js';
import { createIdentityService } from './services/identityService.js';
import { createProfileService } from './services/profileService.js';
import { createIdentityController } from './controllers/identityController.js';
import { identityRoutes } from './routes/identityRoutes.js';
import { createCatalogModel } from './models/catalogModel.js';
import { createCatalogService } from './services/catalogService.js';
import { createCatalogController } from './controllers/catalogController.js';
import { catalogRoutes } from './routes/catalogRoutes.js';
import { createImageStorage } from './models/imageStorage.js';
import { createImageUploadService } from './services/imageUploadService.js';
import { createImageUploadController } from './controllers/imageUploadController.js';
import { imageUploadRoutes } from './routes/imageUploadRoutes.js';
import { createFilmGalleryModel } from './models/filmGalleryModel.js';
import { createGalleryStorage } from './models/galleryStorage.js';
import { createFilmGalleryService } from './services/filmGalleryService.js';
import { createFilmGalleryController } from './controllers/filmGalleryController.js';
import { filmGalleryRoutes } from './routes/filmGalleryRoutes.js';
import { createVenueModel } from './models/venueModel.js';
import { createVenueService } from './services/venueService.js';
import { createVenueController } from './controllers/venueController.js';
import { venueRoutes } from './routes/venueRoutes.js';
import { createSessionModel } from './models/sessionModel.js';
import { createSessionService } from './services/sessionService.js';
import { createSessionController } from './controllers/sessionController.js';
import { sessionRoutes } from './routes/sessionRoutes.js';
import { createTeamModel } from './models/teamModel.js';
import { createTeamService } from './services/teamService.js';
import { createTeamController } from './controllers/teamController.js';
import { teamRoutes } from './routes/teamRoutes.js';
import { createTaskModel } from './models/taskModel.js';
import { createTaskService } from './services/taskService.js';
import { createTaskController } from './controllers/taskController.js';
import { taskRoutes } from './routes/taskRoutes.js';
import { createNotificationModel } from './models/notificationModel.js';
import { createNotificationService } from './services/notificationService.js';
import { createNotificationController } from './controllers/notificationController.js';
import { notificationRoutes } from './routes/notificationRoutes.js';
import { unitCommunicationRoutes } from './routes/unitCommunicationRoutes.js';
import { createUnitCommunicationService } from './services/unitCommunicationService.js';
import { createSupplierModel } from './models/supplierModel.js';
import { createSupplierService } from './services/supplierService.js';
import { createSupplierController } from './controllers/supplierController.js';
import { supplierRoutes } from './routes/supplierRoutes.js';
import { createProductModel } from './models/productModel.js';
import { createProductService } from './services/productService.js';
import { createProductController } from './controllers/productController.js';
import { productRoutes } from './routes/productRoutes.js';
import { createCommerceGalleryModel } from './models/commerceGalleryModel.js';
import { createCommerceGalleryService } from './services/commerceGalleryService.js';
import { createCommerceGalleryController } from './controllers/commerceGalleryController.js';
import { commerceGalleryRoutes } from './routes/commerceGalleryRoutes.js';
import { join } from 'node:path';
import { createComboModel } from './models/comboModel.js';
import { createComboService } from './services/comboService.js';
import { createComboController } from './controllers/comboController.js';
import { comboRoutes } from './routes/comboRoutes.js';
import { createSupplierTransportModel } from './models/supplierTransportModel.js';
import { createSupplierTransportService } from './services/supplierTransportService.js';
import { createSupplierTransportController } from './controllers/supplierTransportController.js';
import { supplierTransportRoutes } from './routes/supplierTransportRoutes.js';
import { createInventoryModel } from './models/inventoryModel.js';
import { createInventoryService } from './services/inventoryService.js';
import { createInventoryController } from './controllers/inventoryController.js';
import { inventoryRoutes } from './routes/inventoryRoutes.js';
import { createSupplyModel } from './models/supplyModel.js';
import { createSupplyService } from './services/supplyService.js';
import { createSupplyController } from './controllers/supplyController.js';
import { supplyRoutes } from './routes/supplyRoutes.js';
import { createPricingModel } from './models/pricingModel.js';
import { createPricingService } from './services/pricingService.js';
import { createPricingController } from './controllers/pricingController.js';
import { pricingRoutes } from './routes/pricingRoutes.js';
import { unavailablePaymentProvider } from './providers/paymentProvider.js';
import { createPaymentMethodModel } from './models/paymentMethodModel.js';
import { createPaymentMethodService } from './services/paymentMethodService.js';
import { createPaymentMethodController } from './controllers/paymentMethodController.js';
import { paymentMethodRoutes } from './routes/paymentMethodRoutes.js';
import { createPaymentModel } from './models/paymentModel.js';
import { createPaymentService } from './services/paymentService.js';
import { createPaymentController } from './controllers/paymentController.js';
import { paymentRoutes,paymentWebhookRoutes } from './routes/paymentRoutes.js';
import {createRefundModel} from './models/refundModel.js';
import {createRefundService} from './services/refundService.js';
import {createRefundController} from './controllers/refundController.js';
import {refundRoutes} from './routes/refundRoutes.js';
import {createOrderModel} from './models/orderModel.js';
import {createOrderService} from './services/orderService.js';
import {createPurchaseDocumentService} from './services/purchaseDocumentService.js';
import {createOrderController} from './controllers/orderController.js';
import {orderRoutes} from './routes/orderRoutes.js';
import {createCheckoutService} from './services/checkoutService.js';
import {createCounterOrderService} from './services/counterOrderService.js';
import {createSeatOccupancyService} from './services/seatOccupancyService.js';
import {createTicketModel} from './models/ticketModel.js';
import {createTicketService} from './services/ticketService.js';
import {createTicketController} from './controllers/ticketController.js';
import {ticketRoutes} from './routes/ticketRoutes.js';
import {createStreamingModel} from './models/streamingModel.js';
import {createStreamingService} from './services/streamingService.js';
import {createStreamingController} from './controllers/streamingController.js';
import {streamingRoutes} from './routes/streamingRoutes.js';
import {unavailableStreamingProvider} from './providers/streamingProvider.js';
import {createPlanModel} from './models/planModel.js';
import {createPlanService} from './services/planService.js';
import {createParticipationService} from './services/participationService.js';
import {createParticipationModel} from './models/participationModel.js';
import {createParticipationController} from './controllers/participationController.js';
import {participationRoutes} from './routes/participationRoutes.js';
import {createSubscriptionBillingModel} from './models/subscriptionBillingModel.js';
import {createSubscriptionBillingService} from './services/subscriptionBillingService.js';
import {createIbgeIpcaProvider} from './providers/ibgeIpcaProvider.js';
import {createPlanController} from './controllers/planController.js';
import {planRoutes} from './routes/planRoutes.js';
import {createNewsletterModel} from './models/newsletterModel.js';
import {createNewsletterService} from './services/newsletterService.js';
import {createNewsletterController} from './controllers/newsletterController.js';
import {newsletterRoutes} from './routes/newsletterRoutes.js';
import {unavailableNewsletterEmailProvider} from './providers/newsletterEmailProvider.js';
import {createNewsletterDeliveryModel} from './models/newsletterDeliveryModel.js';
import {createNewsletterDeliveryService} from './services/newsletterDeliveryService.js';
import {createNewsletterDeliveryController} from './controllers/newsletterDeliveryController.js';
import {newsletterDeliveryWebhookRoutes} from './routes/newsletterDeliveryRoutes.js';
import {createSupportModel} from './models/supportModel.js';
import {createSupportService} from './services/supportService.js';
import {createSupportController} from './controllers/supportController.js';
import {supportRoutes} from './routes/supportRoutes.js';
import {createNewsletterCampaignModel} from './models/newsletterCampaignModel.js';
import {createNewsletterCampaignService} from './services/newsletterCampaignService.js';
import {createNewsService} from './services/newsService.js';
import {newsRoutes} from './routes/newsRoutes.js';
import {createNewsletterCampaignController} from './controllers/newsletterCampaignController.js';
import {newsletterCampaignRoutes} from './routes/newsletterCampaignRoutes.js';
import {createContentModel} from './models/contentModel.js';
import {createContentService} from './services/contentService.js';
import {createAssistantService} from './services/assistantService.js';
import {createAgePolicy} from './services/agePolicyService.js';
import {createContentController} from './controllers/contentController.js';
import {contentRoutes} from './routes/contentRoutes.js';
import {createOpenAiAssistantProvider} from './providers/assistantProvider.js';
import {createAssistantShowtimes} from './services/assistantShowtimes.js';
import {createReportModel} from './models/reportModel.js';
import {createReportService} from './services/reportService.js';
import {createSocialProgramService} from './services/socialProgramService.js';
import {socialProgramRoutes} from './routes/socialProgramRoutes.js';
import {createReportController} from './controllers/reportController.js';
import {reportRoutes} from './routes/reportRoutes.js';
import {createSalesModel} from './models/salesModel.js';
import {createSalesService} from './services/salesService.js';
import {createSalesController} from './controllers/salesController.js';
import {salesRoutes} from './routes/salesRoutes.js';
import {createAdminStreamingModel} from './models/adminStreamingModel.js';
import {createAdminStreamingService} from './services/adminStreamingService.js';
import {createAdminStreamingController} from './controllers/adminStreamingController.js';
import {adminStreamingRoutes} from './routes/adminStreamingRoutes.js';

const specification = JSON.parse(readFileSync(new URL('./docs/openapi.json', import.meta.url), 'utf8'));

export function createApp({ config, database, logQueue, retention, sessionProvider, storeFactory, identityModel, identityProviders = unavailableIdentityProviders(), captchaProvider = unavailableCaptchaProvider(), paymentProvider = unavailablePaymentProvider(), streamingProvider = unavailableStreamingProvider(), newsletterEmailProvider = unavailableNewsletterEmailProvider(), assistantProvider, ipcaProvider = createIbgeIpcaProvider(), lifecycle = { stopping: false }, registerRoutes, registerCleanup }) {
    const app = express();
    app.disable('x-powered-by');
    app.set('trust proxy', config.trustProxy.length ? config.trustProxy : false);
    app.set('json replacer', (key, value) => typeof value === 'bigint' ? value.toString() : value);
    const limits = createLimits(config, storeFactory, registerCleanup);
    app.locals.close = () => limits.close();
    const tokens = createJwt(config.jwt);
    const identity = createIdentityService({ database, model: identityModel ?? createIdentityModel(database), config, tokens, providers: identityProviders, onAccountCreated:(connection,userId)=>notifications.emit(connection,{
        recipientId:String(userId),type:'ACCOUNT_WELCOME',dedupeKey:'account-created',title:'Sua conta CineAstra está pronta',
        message:'Esta central reúne avisos sobre sua conta e as atividades que você acompanha no CineAstra.'
    }) });
    const supplierModel=createSupplierModel(database);
    const profile = createProfileService({ identity, config, providers: identityProviders, supplierModel });
    const auth = createAuthMiddleware(tokens, createAccessService(createUserAccessModel(database), sessionProvider ?? identity.sessionProvider, config.security));
    const dependencies = { auth, limits: limits.flows, captcha: captchaProvider, security: config.security };
    app.use(requestId);
    app.use(logMiddleware(logQueue, { sampleRate: config.logging.sampleRate }));
    app.use(helmet());
    app.use(deadline(config.httpTimeout));
    const originAllowed = origin => !origin || config.origins.includes(origin);
    app.use(cors({ origin(origin, cb) {
        cb(null, originAllowed(origin));
    }, methods: ['GET', 'HEAD', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization', 'Idempotency-Key'], exposedHeaders: ['X-Request-Id', 'Retry-After'], credentials: false, maxAge: 600, preflightContinue: true }));
    app.use(limits.general);
    app.use((req, res, next) => {
        if (!originAllowed(req.get('Origin'))) return next(new ApiError('Origem não permitida', 403, null, 'CORS_DENIED'));
        if (req.method === 'OPTIONS') return res.status(204).end();
        next();
    });
    const inventory=createInventoryService({ model: createInventoryModel(database), identity });
    const pricing=createPricingService({ model: createPricingModel(database), identity, simulated: paymentProvider.name==='simulado' });
    const orderModel=createOrderModel();
    const agePolicy=createAgePolicy({allowSelfDeclaredAge:config.identity.allowSelfDeclaredAge});
    const socialProgram=createSocialProgramService({database,identity,simulated:paymentProvider.name==='simulado'});
    const orders=createOrderService({model:orderModel,identity,pricing,agePolicy,socialProgram});
    const purchaseDocuments=createPurchaseDocumentService({model:orderModel,identity,secret:config.jwt.secret});
    const ticketModel=createTicketModel(database);
    const tickets=createTicketService({model:ticketModel,identity});
    app.locals.consumeAtReader=tickets.consumeAtReader;
    const streaming=createStreamingService({model:createStreamingModel(),identity,provider:streamingProvider,agePolicy});
    const notifications = createNotificationService({ model: createNotificationModel(database), identity });
    const planModel=createPlanModel();
    const participation=createParticipationService({model:createParticipationModel(),identity,notifications,agePolicy});
    const billing=createSubscriptionBillingService({model:createSubscriptionBillingModel(database),plans:planModel,participation,identity,notifications,ipca:ipcaProvider});
    app.locals.billing=billing;
    const content=createContentService({model:createContentModel(),identity,checkoutSigningKey:config.jwt.secret,simulated:paymentProvider.name==='simulado'});
    const refunds=createRefundService({model:createRefundModel(database),identity,provider:paymentProvider,termsVersion:config.identity?.termsVersion??content.simulatedTermsVersion,socialProgram,notifications});
    const plans=createPlanService({model:planModel,identity,billing,contracts:content,agePolicy,notifications});
    const checkout=createCheckoutService({model:orderModel,orders,identity,pricing,inventory,seats:createSeatOccupancyService(),tickets,streaming,contracts:content});
    app.locals.checkout=checkout;
    const paymentMethods=createPaymentMethodService({ model: createPaymentMethodModel(database), identity, provider: paymentProvider });
    const paymentService=createPaymentService({ model: createPaymentModel(database), methods:paymentMethods, identity, provider:paymentProvider,checkout,subscriptions:plans,socialProgram,refunds,notifications });
    const payments=createPaymentController(paymentService);
    const sessionModel=createSessionModel(database);
    const counter=createCounterOrderService({identity,ticketModel,orderModel,sessionModel,salesModel:createSalesModel(),orders,checkout,payment:paymentService});
    app.use('/api/payments/webhooks',express.raw({type:'application/json',limit:'64kb',inflate:false}),paymentWebhookRoutes(payments));
    const newsletterDelivery=createNewsletterDeliveryService({database,model:createNewsletterDeliveryModel(),provider:newsletterEmailProvider});
    app.locals.newsletterDelivery=newsletterDelivery;
    app.locals.newsletterDeliveryEnabled=newsletterEmailProvider.available!==false;
    app.use('/api/newsletter/webhooks',express.raw({type:'application/json',limit:'64kb',inflate:false}),newsletterDeliveryWebhookRoutes(createNewsletterDeliveryController(newsletterDelivery)));
    app.patch(['/api/admin/locations/:localId/rooms/:roomId/scene','/api/unit/locations/:localId/rooms/:roomId/scene'],
        express.json({ limit: '384kb', strict: true, inflate: false }));
    app.use(express.json({ limit: config.bodyLimit, strict: true, inflate: false }));
    app.use(express.urlencoded({ limit: config.bodyLimit, extended: false, parameterLimit: 50, inflate: false }));
    app.use(infrastructureRoutes(createHealthController(createHealthService(database, retention, lifecycle))));
    if (config.docsEnabled && !config.production) {
        const spec = { ...specification, servers: [{ url: config.publicOrigin }] };
        app.get('/openapi.json', (req, res) => { res.set('Cache-Control', 'no-store'); res.json(spec); });
        // Ajuste CSP apenas nesta UI; nenhuma lib externa, não relaxar API global.
        app.use('/api-docs', helmet.contentSecurityPolicy({ directives: { defaultSrc: ["'self'"], scriptSrc: ["'self'"], styleSrc: ["'self'", "'unsafe-inline'"], imgSrc: ["'self'", 'data:'], connectSrc: ["'self'"], upgradeInsecureRequests: null } }),
            (req, res, next) => { res.set('Cache-Control', 'no-store'); next(); },
            swaggerUi.serveFiles(spec, { swaggerOptions: { persistAuthorization: false, validatorUrl: null } }),
            swaggerUi.setup(spec, { swaggerOptions: { persistAuthorization: false, validatorUrl: null }, customSiteTitle: 'CineAstra API' }));
    }
    app.use(dashboardRoutes(createDashboardController(createDashboardService({model:createDashboardModel(),identity})),dependencies));
    const promotional = createPromotionalModel(database);
    app.use(promotionalRoutes(createPromotionalController(createPromotionalService({model:promotional,identity})),dependencies));
    app.use(experienceRequestRoutes(createExperienceRequestService({identity,promotional,notifications}),dependencies));
    app.use(adminDirectoryRoutes(createAdminDirectoryController(createAdminDirectoryService({model:createAdminDirectoryModel(),identity})),dependencies));
    app.use(snackCatalogRoutes(createSnackCatalogController(createSnackCatalogService({model:createSnackCatalogModel(database)}))));
    app.use(identityRoutes(createIdentityController(identity, profile), dependencies));
    app.use(streamingProgressRoutes(createStreamingProgressController(createStreamingProgressService({model:createStreamingProgressModel(),identity})),dependencies));
    app.use(streamingFavoriteRoutes(createStreamingFavoriteController(createStreamingFavoriteService({model:createStreamingFavoriteModel(),identity})),dependencies));
    app.use(streamingPhotoRoutes(createStreamingPhotoController(createStreamingPhotoService({model:createStreamingPhotoModel(),identity})),dependencies));
    app.use(streamingProfileRoutes(createStreamingProfileController(createStreamingProfileService({model:createStreamingProfileModel(),identity})),dependencies));
    app.use(newsletterRoutes(createNewsletterController(createNewsletterService({database,model:createNewsletterModel(),emailProvider:newsletterEmailProvider})),dependencies));
    app.use(newsletterCampaignRoutes(createNewsletterCampaignController(createNewsletterCampaignService({model:createNewsletterCampaignModel(),identity,deliveryEnabled:app.locals.newsletterDeliveryEnabled})),dependencies));
    app.use(newsRoutes(createNewsService({database,identity}),dependencies));
    const support=createSupportService({model:createSupportModel(),identity,notifications});
    app.locals.support=support;
    app.use(supportRoutes(createSupportController(support),dependencies));
    const catalog = createCatalogService({ model: createCatalogModel(database), identity, mediaHosts: config.catalog?.mediaHosts ?? [] });
    const venues = createVenueService({ model: createVenueModel(database), identity });
    const sessions = createSessionService({ model: sessionModel, identity, refunds });
    const assistant = assistantProvider ?? createOpenAiAssistantProvider({
        ...config.assistant,
        timeoutMs: Math.max(1, Math.min(6500, Math.floor(config.httpTimeout * 0.65))),
        loadFaq: async () => (await content.get('faq')).body.items,
        loadNowPlaying: titulo => catalog.listFilms({ cinema: true, upcoming: false, limit: 8, titulo }, false),
        answerShowtimes: createAssistantShowtimes({ catalog, venues, sessions })
    });
    app.use(contentRoutes(createContentController(content,createAssistantService({identity,support,provider:assistant})),dependencies));
    app.use(reportRoutes(createReportController(createReportService({model:createReportModel(),identity,allowedRoutes:Object.keys(specification.paths).map(path=>path.replace(/\{(\w+)\}/g,':$1'))})),dependencies));
    app.use(salesRoutes(createSalesController(createSalesService({model:createSalesModel(),identity,checkout,paymentService,simulatedPixEnabled:paymentProvider.name==='simulado'})),dependencies));
    app.use(adminStreamingRoutes(createAdminStreamingController(createAdminStreamingService({model:createAdminStreamingModel(),identity})),dependencies));
    app.use(catalogRoutes(createCatalogController(catalog), dependencies));
    const staging = createImageStorage({ ...config.imageUpload, enforceOwner: true });
    app.use(imageUploadRoutes(createImageUploadController(createImageUploadService({
        storage: staging,
        authorize: context => identity.transaction(async c => {
            if (!['ADMIN','FORNECEDOR'].includes((await identity.activeActor(c, context)).tipo_usuario)) throw ApiError.acessoNegado();
        }, context)
    })), dependencies));
    app.use(filmGalleryRoutes(createFilmGalleryController(createFilmGalleryService({
        model: createFilmGalleryModel(database), identity,
        storage: createGalleryStorage({ directory: config.gallery?.directory, staging })
    })), dependencies));
    app.use(venueRoutes(createVenueController(venues), dependencies));
    app.use(sessionRoutes(createSessionController(sessions), dependencies));
    const teams=createTeamService({model:createTeamModel(database),identity,notifications,bcryptCost:config.identity.bcryptCost});
    app.locals.teams=teams;
    app.use(teamRoutes(createTeamController(teams),dependencies));
    app.use(taskRoutes(createTaskController(createTaskService({ model: createTaskModel(database), identity })), dependencies));
    app.use(notificationRoutes(createNotificationController(notifications), dependencies));
    app.use(unitCommunicationRoutes(createUnitCommunicationService({identity,notifications}),dependencies));
    app.use(supplierRoutes(createSupplierController(createSupplierService({ model: supplierModel, identity })), dependencies));
    app.use(productRoutes(createProductController(createProductService({ model: createProductModel(database), identity, pricing })), dependencies));
    app.use(commerceGalleryRoutes(createCommerceGalleryController(createCommerceGalleryService({
        model: createCommerceGalleryModel(database), identity,
        storage: {
            inputs: createGalleryStorage({ directory: config.gallery?.directory ? join(config.gallery.directory, 'inputs') : null, staging, namespace: 'input-images' }),
            combos: createGalleryStorage({ directory: config.gallery?.directory ? join(config.gallery.directory, 'combos') : null, staging, namespace: 'combo-images' })
        }
    })), dependencies));
    app.use(comboRoutes(createComboController(createComboService({ model: createComboModel(database), identity, pricing })), dependencies));
    app.use(supplierTransportRoutes(createSupplierTransportController(createSupplierTransportService({ model: createSupplierTransportModel(), identity })), dependencies));
    app.use(inventoryRoutes(createInventoryController(inventory), dependencies));
    app.use(supplyRoutes(createSupplyController(createSupplyService({ model: createSupplyModel(database), identity, notifications })), dependencies));
    app.use(pricingRoutes(createPricingController(pricing), dependencies));
    app.use(orderRoutes(createOrderController(orders,checkout,content,counter,purchaseDocuments),dependencies));
    app.use(ticketRoutes(createTicketController(tickets),dependencies));
    app.use(streamingRoutes(createStreamingController(streaming),dependencies));
    app.use(planRoutes(createPlanController(plans),dependencies));
    app.use(participationRoutes(createParticipationController(participation),dependencies));
    app.use(paymentMethodRoutes(createPaymentMethodController(paymentMethods), dependencies));
    app.use(paymentRoutes(payments,dependencies));
    app.use(refundRoutes(createRefundController(refunds),dependencies));
    app.use(socialProgramRoutes(socialProgram,dependencies));
    // Ponto de composição para módulos futuros e fixtures explícitas de testes.
    registerRoutes?.(app, dependencies);
    app.use((req, res, next) => next(ApiError.naoEncontrado()));
    app.use(errorMiddleware);
    return app;
}
export default createApp;
