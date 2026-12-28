// Simple Node script to update featuredImage for a blog post using Prisma Client
const { PrismaClient } = require('@prisma/client');

const prisma = new PrismaClient();

async function updateFeaturedImage(slug, imagePath) {
  try {
    const result = await prisma.blog_posts.update({
      where: { slug: slug },
      data: { featuredImage: imagePath }
    });
    console.log(`✅ Updated "${slug}": featuredImage = ${imagePath}`);
    console.log(`   Post title: ${result.title}`);
    return true;
  } catch (error) {
    console.error(`❌ Failed to update "${slug}":`);
    console.error(`   ${error.message}`);
    return false;
  } finally {
    await prisma.$disconnect();
  }
}

// CLI args: node update-featuredimage.js <slug> <image-path>
const args = process.argv.slice(2);
if (args.length < 2) {
  console.error('Usage: node update-featuredimage.js <slug> <image-path>');
  process.exit(1);
}

const [slug, imagePath] = args;
updateFeaturedImage(slug, imagePath).then(success => {
  process.exit(success ? 0 : 1);
});