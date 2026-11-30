export default function HomeTabLayout({ children }: { children: React.ReactNode }) {
  return <ProfileRoot>{children}</ProfileRoot>;
}

function ProfileRoot({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex h-full min-h-0 w-full min-w-0 max-w-full flex-1 flex-col overflow-hidden bg-[#141416]">
      {children}
    </div>
  );
}