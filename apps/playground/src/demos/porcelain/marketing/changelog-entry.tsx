import { ChangelogEntry } from "@kilnui/react/porcelain";

export default function ChangelogEntryExample() {
  return (
    <ChangelogEntry
      version="Shop update"
      date="March 6, 2027"
      dateTime="2027-03-06"
      title="Order by Friday, collect on Saturday"
      description="You can now set a weekly order once, and we bake it for you every Saturday until you stop it."
      changes={[
        { kind: "new", text: "Weekly orders: pick your loaves once, pause any week from your account." },
        { kind: "improved", text: "Every product lists its flour, seeds and allergens, copied from our recipe cards." },
        { kind: "fixed", text: "Collection times no longer offer slots after the shop has closed." },
      ]}
      details={
        <>
          <p>Weekly orders close at 6 pm on Friday, the same time as one-off orders, because that is when we start the dough.</p>
          <p>If you are away, pause the week before Friday evening and nothing is baked or charged.</p>
        </>
      }
      author={{ name: "Elsie Marr", role: "Bakes, and keeps the website" }}
    />
  );
}
