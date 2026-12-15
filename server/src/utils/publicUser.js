export default function toPublicUser(user) {
  return {
    id: user._id.toString(),
    name: user.name,
    email: user.email,
    isAdmin: user.isAdmin,
    photoUrl: user.photoUrl,
    bio: user.bio,
    role: user.role,
    skills: user.skills,
    genres: user.genres,
    location: user.location,
    createdAt: user.createdAt,
  };
}
