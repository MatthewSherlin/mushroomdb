//! An implementation crate of mushroomdb, published so the others can be installed.
//! Its API carries no stability promise and may change in any release; depend on the
//! `mushroomdb` crate instead. See
//! <https://matthewsherlin.github.io/mushroomdb/docs/compatibility.html>.

pub mod cypher;
pub mod filter;
pub mod result;
pub mod traverse;
pub mod value_ops;
pub mod view;
pub mod visible;

pub use core_storage::{v11_display_text, Value};
pub use filter::{eval_cmp, eval_filter, CmpOp, Filter};
pub use result::{
    node_element_id, relationship_element_id, Entity, EntityKind, NodeEntity, PathEntity,
    RelationshipEntity, ResultSet, ValueEntityTree, WriteStats,
};
pub use traverse::{expand, neighborhood, Dir, EdgeRef, Neighborhood};
pub use value_ops::{cmp_optional, cmp_values, values_equal};
pub use view::GraphView;
pub use visible::VisibleSet;
