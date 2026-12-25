using API.Controllers;
using API.Data;
using API.Entities;
using API.Middleware;
using API.RequestHelpers;
using API.Services;
using API.Services.Emails;
using API.Services.Notifications;
using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;

var builder = WebApplication.CreateBuilder(args);

// Add services to the container.
builder.Services.Configure<CloudinarySettings>(builder.Configuration.GetSection("Cloudinary"));
builder.Services.Configure<EmailSettings>(builder.Configuration.GetSection("Email"));
builder.Services.AddHttpContextAccessor();
builder.Services.AddHttpClient("brevo", x => x.Timeout = TimeSpan.FromSeconds(20));
builder.Services.AddControllers();
builder.Services.AddSignalR();
builder.Services.AddSingleton<NotificationInterceptor>();
builder.Services.AddDbContext<StoreContext>((services, opt) =>
{
    opt.UseSqlServer(builder.Configuration.GetConnectionString("DefaultConnection"), sql =>
        sql.EnableRetryOnFailure(6, TimeSpan.FromSeconds(15), null)
    );
    opt.AddInterceptors(services.GetRequiredService<NotificationInterceptor>());
});

builder.Services.AddCors();
builder.Services.AddAutoMapper(cfg => { }, AppDomain.CurrentDomain.GetAssemblies());
builder.Services.AddTransient<ExceptionMiddleware>();
builder.Services.AddSingleton<Stripe.IStripeClient>(_ => new Stripe.StripeClient(
    builder.Configuration["StripeSettings:SecretKey"]
));
builder.Services.AddScoped<PaymentsService>();
builder.Services.AddScoped<ImageService>();
builder.Services.AddScoped<DiscountService>();
builder.Services.AddScoped<OrdersService>();
builder.Services.AddScoped<ReturnsService>();
builder.Services.AddScoped<ProductPhotosService>();
builder.Services.AddScoped<BulkProductsService>();
builder.Services.AddScoped<AnalyticsService>();
builder.Services.AddScoped<DemoAccounts>();
builder.Services.AddScoped<EmailOutbox>();
builder.Services.AddScoped<Notifier>();
// Wake the background jobs, which otherwise leave the database alone
builder.Services.AddSingleton<OrderSignal>();
builder.Services.AddSingleton<EmailSignal>();
builder.Services.AddHostedService<AbandonedOrdersService>();
builder.Services.AddHostedService<EmailSender>();
builder
    .Services.AddIdentityApiEndpoints<User>(opt =>
    {
        opt.User.RequireUniqueEmail = true;
        // The messages of AccountController mention these 5 minutes
        opt.Lockout.MaxFailedAccessAttempts = 5;
        opt.Lockout.DefaultLockoutTimeSpan = TimeSpan.FromMinutes(5);
    })
    .AddRoles<IdentityRole>()
    .AddEntityFrameworkStores<StoreContext>();

var app = builder.Build();

// Configure the HTTP request pipeline.
app.UseMiddleware<ExceptionMiddleware>();

app.UseDefaultFiles();
app.UseStaticFiles();

app.UseCors(opt =>
{
    opt.AllowAnyHeader().AllowAnyMethod().AllowCredentials().WithOrigins("https://localhost:3000");
});

app.UseAuthentication();
app.UseAuthorization();

app.MapControllers();
app.MapHub<NotificationHub>("api/hubs/notifications");
app.MapGroup("api").MapIdentityApi<User>();
// An unknown API address is an error. Without this it would get the web page and a 200 OK
app.MapFallback("api/{**path}", () => Results.NotFound());
app.MapFallbackToController("Index", "Fallback");

await DbInitializer.InitDb(app);

app.Run();
