import mongoose from 'mongoose';

export const ensurePermanentAdmin = async () => {
  try {
    const adminEmail = 'ayush108ayush108@gmail.com';
    const User = (await import('../models/User.js')).default;

    // Strict single-admin policy: Demote any other unauthorized accounts back to 'user'
    await User.updateMany(
      {
        email: { $ne: adminEmail },
        role: 'admin',
      },
      {
        $set: { role: 'user' },
      }
    );

    let admin = await User.findOne({ email: adminEmail }).select('+password');
    if (!admin) {
      admin = new User({
        name: 'Ayush Admin',
        email: adminEmail,
        password: '1234qwer',
        role: 'admin',
        accountStatus: 'active',
        emailVerified: true,
      });
      await admin.save();
      console.log(`[Admin] Permanent admin created: ${adminEmail}`);
    } else {
      let needsSave = false;
      const matchesPassword = await admin.comparePassword('1234qwer');
      if (!matchesPassword) {
        admin.password = '1234qwer';
        needsSave = true;
      }
      if (admin.role !== 'admin') {
        admin.role = 'admin';
        needsSave = true;
      }
      if (admin.accountStatus !== 'active') {
        admin.accountStatus = 'active';
        needsSave = true;
      }
      if (needsSave) {
        await admin.save();
        console.log(`[Admin] Permanent admin credentials secured: ${adminEmail}`);
      }
    }
  } catch (err) {
    console.error('[Admin Init Warning]', err.message);
  }
};

let lastDbError = null;

export const getDBStatus = () => ({
  connected: mongoose.connection.readyState === 1,
  readyState: mongoose.connection.readyState,
  error: lastDbError,
});

export const connectDB = async () => {
  const primaryUri = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/lost_and_found';
  const dbName = process.env.DB_NAME || 'lost_and_found';

  try {
    const conn = await mongoose.connect(primaryUri, {
      dbName,
      serverSelectionTimeoutMS: 5000,
    });
    lastDbError = null;
    console.log(`[Database] MongoDB Connected: ${conn.connection.host} (DB: ${conn.connection.name})`);
    await ensurePermanentAdmin();
    return true;
  } catch (error) {
    lastDbError = error.message;
    console.error(`[Database Error] ${error.message}`);

    // In local development, automatically fall back to local MongoDB if remote Atlas DNS/connection fails
    if (
      process.env.NODE_ENV !== 'production' &&
      primaryUri !== 'mongodb://127.0.0.1:27017/lost_and_found' &&
      !primaryUri.includes('127.0.0.1') &&
      !primaryUri.includes('localhost')
    ) {
      try {
        console.log('[Database] Falling back to local MongoDB at mongodb://127.0.0.1:27017...');
        const localConn = await mongoose.connect('mongodb://127.0.0.1:27017', {
          dbName,
          serverSelectionTimeoutMS: 3000,
        });
        lastDbError = null;
        console.log(`[Database] Local MongoDB Connected: ${localConn.connection.host} (DB: ${localConn.connection.name})`);
        await ensurePermanentAdmin();
        return true;
      } catch (localErr) {
        lastDbError = `${error.message} (local fallback also failed: ${localErr.message})`;
        console.error(`[Database Local Fallback Error] ${localErr.message}`);
      }
    }

    return false;
  }
};
