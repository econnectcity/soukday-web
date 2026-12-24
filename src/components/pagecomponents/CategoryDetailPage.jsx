import React from "react";
import Layout from "../layout/Layout";
import CategoryDetail from "../categories/CategoryDetail";

const CategoryDetailPage = () => {
  return (
    <Layout hideHeader={true} hideFooter={true}>
      <CategoryDetail />
    </Layout>
  );
};

export default CategoryDetailPage;
