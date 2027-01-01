"use client";
import { useState } from "react";
import { productName } from "~/lib/brand";
import { api } from "~/trpc/react";
import { Loading } from "./common";
import { Form } from "./Form";
import { CopyInvitation, useEmailEnabled } from "./InviteDelivery";

export function InviteFriend() {
  const email = useEmailEnabled();
  const [address, setAddress] = useState("");
  const invite = api.sharing.inviteFriend.useMutation({
    onSuccess: () => setAddress(""),
  });
  if (email.isLoading) return <Loading />;
  // The server has the last word when the answer above is missing or stale.
  const off =
    email.data === false || invite.error?.data?.code === "PRECONDITION_FAILED";
  if (off)
    return (
      <>
        <p className="mb-2">
          Email is off. Copy the link and send it to your friend.
        </p>
        <CopyInvitation path="/" />
      </>
    );
  return (
    <Form
      label="Send invitation"
      error={invite.error?.message}
      disabled={invite.isPending || !address.trim()}
      submit={() => invite.mutate({ email: address })}
    >
      <p>
        Invite someone to start their own {productName} library. This doesn’t
        share any of your articles or notes.
      </p>
      <label>
        Google email
        <input
          required
          autoFocus
          type="email"
          maxLength={254}
          disabled={invite.isPending}
          value={address}
          placeholder="friend@example.com"
          onChange={(e) => {
            setAddress(e.target.value);
            invite.reset();
          }}
        />
      </label>
      {/* The same words for every address: they must not reveal an account. */}
      <p role="status" className="text-accent! font-medium">
        {invite.isSuccess &&
          "Invitation requested. We email friends who haven’t joined yet, once each."}
      </p>
    </Form>
  );
}
