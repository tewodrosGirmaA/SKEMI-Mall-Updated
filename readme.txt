skmei-clone/
├── src/
│   ├── config/
│   │   ├── databases.js      # Separate database configs
│   │   ├── dbInit.js         # Database initialization
│   │   └── seedData.js       # Sample data seeding
│   ├── controllers/
│   │   ├── ProductController.js    # Product CRUD operations
│   │   ├── CategoryController.js   # Category management
│   │   ├── UserController.js       # User management
│   │   └── ContactMessageController.js # Message handling
│   ├── middleware/
│   │   ├── auth.js           # Authentication middleware
│   │   └── upload.js         # File upload handling
│   ├── models/
│   │   ├── Product.js        # Product model
│   │   ├── Category.js       # Category model
│   │   ├── User.js           # User model
│   │   └── ContactMessage.js # Message model
│   ├── routes/
│   │   ├── productRoutes.js  # Product API routes
│   │   ├── userRoutes.js     # User API routes
│   │   ├── messageRoutes.js  # Message API routes
│   │   └── pageRoutes.js     # Page serving routes
│   └── server.js             # Main server file
├── public/
│   ├── css/style.css         # Custom styling
│   ├── js/
│   │   ├── main.js           # Frontend functionality
│   │   └── admin.js          # Admin dashboard JS
│   ├── images/               # Static images
│   └── uploads/              # User uploaded files
├── views/
│   ├── admin/                # Admin dashboard pages
│   │   ├── dashboard.html
│   │   ├── products.html
│   │   ├── messages.html
│   │   └── login.html
│   ├── verify.html           # Product verification
│   ├── global-footprint.html # Global presence
│   └── contact.html          # Contact form
└── package.json              # Dependencies