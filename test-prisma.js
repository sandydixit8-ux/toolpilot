// Test Prisma connection
const { PrismaClient } = require('@prisma/client');

const prisma = new PrismaClient();

prisma.\$connect()
  .then(() => {
    console.log('Connected to DB');
    // Try to find a blog post
    const post = await prisma.blog_posts.findFirst({ where: { slug: 'how-to-estimate-database-size-and-storage-growth' } });
    console.log('Found post:', post ? 'YES' : 'NO');
    if (post) {
      console.log('Current featuredImage:', post.featuredImage);
    }
    return prisma.\$disconnect();
  })
  .then(() => process.exit(0))
  .catch(e => {
    console.error('Error:', e.message);
    process.exit(1);
  });