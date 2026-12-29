const prisma = require("../lib/prisma");
const { removeUploads } = require("../lib/uploads");

exports.createBlog = async (req, res) => {
  const { userId, title, desc, long_desc } = req.body;

  try {
    const blog = await prisma.blogPost.create({
      data: {
        title,
        desc,
        longDesc: long_desc,
        coverImage: req.file?.filename,
        authorId: userId,
      },
    });
    return res.status(201).send({
      message: "Blog Added!",
      blogId: blog.id,
    });
  } catch (err) {
    return res.status(400).send({ message: err });
  }
};

exports.updateBlog = async (req, res) => {
  const { blogId, title, desc, long_desc } = req.body;
  const newCoverImage = req.file?.filename;

  try {
    const blog = await prisma.blogPost.findUnique({ where: { id: blogId } });
    if (!blog) {
      return res.status(404).send({ message: "Blog post not found" });
    }

    await prisma.blogPost.update({
      where: { id: blogId },
      data: {
        title,
        desc,
        longDesc: long_desc,
        coverImage: newCoverImage ?? blog.coverImage,
        uploadTime: new Date(),
      },
    });

    if (newCoverImage) await removeUploads([blog.coverImage]);

    return res.status(200).send({
      message: "Blog post updated!",
      blogId,
    });
  } catch (err) {
    return res.status(400).send({ message: err });
  }
};

exports.getBlogs = async (req, res) => {
  try {
    const posts = await prisma.blogPost.findMany({
      include: { author: { select: { name: true } } },
      orderBy: { uploadTime: "desc" },
    });

    const blogs = posts.map((post) => ({
      id: post.id,
      title: post.title,
      desc: post.desc,
      long_desc: post.longDesc,
      coverImage: post.coverImage,
      upload_time: post.uploadTime,
      views: post.views,
      created_by: post.author.name,
    }));

    return res.status(200).json({ blogs });
  } catch (err) {
    return res.status(500).json({ error: "Error fetching blog posts" });
  }
};

exports.deleteBlogById = async (req, res) => {
  try {
    const { blogId } = req.body.blogId;
    const blog = await prisma.blogPost.delete({ where: { id: blogId } });
    await removeUploads([blog.coverImage]);
    return res.status(200).send({ message: "Blog post deleted!" });
  } catch (err) {
    if (err.code === "P2025") {
      return res.status(404).send({ message: "Blog post not found" });
    }
    return res.status(400).send({ message: err });
  }
};
